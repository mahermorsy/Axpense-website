using Axpense.Domain.Common;

namespace Axpense.Domain.Entities;

/// <summary>
/// An uploaded image (blog featured images and inline article images). Stored in the
/// database so it survives redeploys with the existing SQL Server volume and backups.
/// </summary>
public class MediaFile : BaseEntity
{
    public string FileName { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public long SizeBytes { get; set; }
    public byte[] Data { get; set; } = Array.Empty<byte>();
}
