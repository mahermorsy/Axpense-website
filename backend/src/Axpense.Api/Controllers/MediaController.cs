using Axpense.Api.Infrastructure;
using Axpense.Core.Common.Security;
using Axpense.Core.Features.Media;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;

namespace Axpense.Api.Controllers;

/// <summary>Image uploads for blog articles (featured and inline images).</summary>
[Route("api/media"), Authorize(Policy = Policies.Content)]
public sealed class MediaController : ApiControllerBase
{
    /// <summary>multipart/form-data with one "file" field. JPG, PNG or WebP, max 5 MB.</summary>
    [HttpPost, RequestSizeLimit(6 * 1024 * 1024), RequestFormLimits(MultipartBodyLengthLimit = 6 * 1024 * 1024)]
    public async Task<IActionResult> Upload(IFormFile? file, CancellationToken ct)
    {
        if (file is null || file.Length == 0)
            return ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]> { ["file"] = new[] { "Choose an image to upload." } }));
        if (file.Length > MediaRules.MaxBytes)
            return ValidationProblem(new ValidationProblemDetails(new Dictionary<string, string[]> { ["file"] = new[] { "The image is larger than 5 MB." } }));

        using var ms = new MemoryStream((int)file.Length);
        await file.CopyToAsync(ms, ct);
        return (await Sender.Send(new UploadMediaCommand(file.FileName, ms.ToArray()), ct))
            .ToActionResult(this, m => StatusCode(StatusCodes.Status201Created, m));
    }
}
