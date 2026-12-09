using Axpense.Core.Abstractions;
using Axpense.Core.Common.Cqrs;
using Axpense.Core.Common.Results;
using Axpense.Domain.Entities;
using SkiaSharp;

namespace Axpense.Core.Features.Media;

/// <summary>Result of an upload. <see cref="Url"/> is the site-relative path the website serves.</summary>
public sealed record MediaDto(Guid Id, string Url, string FileName, string ContentType, long SizeBytes);

/// <summary>Binary content for the public image endpoint.</summary>
public sealed record MediaContent(byte[] Data, string ContentType, DateTime CreatedAt);

public static class MediaRules
{
    public const long MaxBytes = 5 * 1024 * 1024; // 5 MB
    public static readonly string[] AllowedTypes = { "image/jpeg", "image/png", "image/webp" };

    public static string UrlFor(Guid id) => $"/media/{id}";

    /// <summary>
    /// Detects the real format from the file's first bytes. The extension and the browser's
    /// Content-Type are ignored, so a renamed HTML/SVG/script file is rejected.
    /// </summary>
    public static string? DetectImageType(ReadOnlySpan<byte> b)
    {
        if (b.Length >= 3 && b[0] == 0xFF && b[1] == 0xD8 && b[2] == 0xFF) return "image/jpeg";
        if (b.Length >= 8 && b[0] == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47
            && b[4] == 0x0D && b[5] == 0x0A && b[6] == 0x1A && b[7] == 0x0A) return "image/png";
        if (b.Length >= 12 && b[0] == (byte)'R' && b[1] == (byte)'I' && b[2] == (byte)'F' && b[3] == (byte)'F'
            && b[8] == (byte)'W' && b[9] == (byte)'E' && b[10] == (byte)'B' && b[11] == (byte)'P') return "image/webp";
        return null;
    }

    public static string SafeFileName(string? name)
    {
        var n = Path.GetFileName(name ?? string.Empty);
        n = new string(n.Where(c => char.IsLetterOrDigit(c) || c is '.' or '-' or '_').ToArray());
        if (n.Length == 0) n = "image";
        return n.Length > 120 ? n[^120..] : n;
    }
}

/// <summary>Uploads an image (JPG, PNG or WebP, at most 5 MB).</summary>
public sealed record UploadMediaCommand(string FileName, byte[] Data) : ICommand<MediaDto>;

public sealed class UploadMediaHandler(IUnitOfWork uow) : ICommandHandler<UploadMediaCommand, MediaDto>
{
    public async Task<Result<MediaDto>> Handle(UploadMediaCommand request, CancellationToken ct)
    {
        if (request.Data is null || request.Data.Length == 0) return Error.Validation("Choose an image to upload.");
        if (request.Data.LongLength > MediaRules.MaxBytes) return Error.Validation("The image is larger than 5 MB.");
        var type = MediaRules.DetectImageType(request.Data);
        if (type is null) return Error.Validation("Only JPG, PNG and WebP images are allowed.");
        // Decode the complete image, not just the magic bytes. Limit decoded dimensions before
        // allocating pixels to prevent small compressed files from consuming excessive memory.
        using var imageData = SKData.CreateCopy(request.Data);
        using var codec = SKCodec.Create(imageData);
        if (codec is null || codec.Info.Width <= 0 || codec.Info.Height <= 0 ||
            (long)codec.Info.Width * codec.Info.Height > 25_000_000)
            return Error.Validation("The image is invalid or its dimensions are too large.");
        using var bitmap = new SKBitmap(codec.Info.Width, codec.Info.Height);
        if (codec.GetPixels(bitmap.Info, bitmap.GetPixels()) != SKCodecResult.Success)
            return Error.Validation("The image is incomplete or invalid.");

        var file = new MediaFile
        {
            FileName = MediaRules.SafeFileName(request.FileName),
            ContentType = type,
            SizeBytes = request.Data.LongLength,
            Data = request.Data,
        };
        await uow.Repository<MediaFile>().AddAsync(file, ct);
        await uow.SaveChangesAsync(ct);
        return new MediaDto(file.Id, MediaRules.UrlFor(file.Id), file.FileName, file.ContentType, file.SizeBytes);
    }
}

/// <summary>Public: the bytes of an uploaded image.</summary>
public sealed record GetMediaQuery(Guid Id) : IQuery<MediaContent>;

public sealed class GetMediaHandler(IUnitOfWork uow, IQueryableExecutor executor) : IQueryHandler<GetMediaQuery, MediaContent>
{
    public async Task<Result<MediaContent>> Handle(GetMediaQuery request, CancellationToken ct)
    {
        var media = await executor.FirstOrDefaultAsync(uow.Repository<MediaFile>().Query()
            .Where(m => m.Id == request.Id)
            .Select(m => new MediaContent(m.Data, m.ContentType, m.CreatedAt)), ct);
        return media is null ? Error.NotFound(nameof(MediaFile), request.Id) : Result<MediaContent>.Success(media);
    }
}
