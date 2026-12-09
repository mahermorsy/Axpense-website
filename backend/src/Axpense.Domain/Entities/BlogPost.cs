using Axpense.Domain.Common;
using Axpense.Domain.Enums;

namespace Axpense.Domain.Entities;

public class BlogPost : BaseEntity
{
    public string Slug { get; set; } = string.Empty;
    public string Title { get; set; } = string.Empty;
    public string Excerpt { get; set; } = string.Empty;
    public string Category { get; set; } = string.Empty;
    public PostStatus Status { get; set; } = PostStatus.Draft;
    public ContentLanguage Language { get; set; } = ContentLanguage.En;
    public DateTime? PublishedAt { get; set; }
    public int Views { get; set; }
    public Guid? AuthorId { get; set; }
    public string? SeoTitle { get; set; }
    public string? SeoDescription { get; set; }

    /// <summary>Article body in Markdown (source of truth since the Markdown editor).</summary>
    public string Content { get; set; } = string.Empty;

    /// <summary>Featured image: "/media/{id}" for uploads, or an absolute https URL.</summary>
    public string? CoverImageUrl { get; set; }
    public string? CoverImageAlt { get; set; }

    /// <summary>Byline shown on the website (defaults to the team name).</summary>
    public string? AuthorName { get; set; }

    /// <summary>Free-form tags (stored comma-separated; commas are not allowed inside a tag).</summary>
    public List<string> Tags { get; set; } = new();

    /// <summary>
    /// Legacy body (heading + text blocks) from before the Markdown editor. Kept so no
    /// existing content is lost; <see cref="Content"/> is filled from it on startup.
    /// </summary>
    public List<BlogSection> Sections { get; set; } = new();

    /// <summary>Converts the legacy sections to Markdown ("## Heading" + body per section).</summary>
    public static string SectionsToMarkdown(IEnumerable<BlogSection> sections) =>
        string.Join("\n\n", sections
            .Where(s => !string.IsNullOrWhiteSpace(s.Heading) || !string.IsNullOrWhiteSpace(s.Body))
            .Select(s => string.IsNullOrWhiteSpace(s.Heading) ? s.Body.Trim() : $"## {s.Heading.Trim()}\n\n{s.Body.Trim()}"));

    /// <summary>Visible on the website: published and not scheduled for later.</summary>
    public bool IsLive(DateTime now) => Status == PostStatus.Published && (PublishedAt is null || PublishedAt <= now);

    public void Publish(DateTime now)
    {
        Status = PostStatus.Published;
        PublishedAt ??= now;
    }
}

public class BlogSection
{
    public string Heading { get; set; } = string.Empty;
    public string Body { get; set; } = string.Empty;
}
