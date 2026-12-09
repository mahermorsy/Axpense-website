using System.Linq.Expressions;
using Axpense.Domain.Entities;
using Axpense.Domain.Enums;

namespace Axpense.Core.Features.Blog;

public sealed record BlogPostDto(
    Guid Id, string Slug, string Title, string Excerpt, string Category, PostStatus Status, ContentLanguage Language,
    DateTime? PublishedAt, int Views, Guid? AuthorId, string? SeoTitle, string? SeoDescription,
    List<BlogSection> Sections, DateTime CreatedAt, DateTime? UpdatedAt,
    string Content, string? CoverImageUrl, string? CoverImageAlt, string? AuthorName, List<string> Tags);

public sealed record BlogPostSummaryDto(
    Guid Id, string Slug, string Title, string Excerpt, string Category, ContentLanguage Language, DateTime? PublishedAt, int Views);

/// <summary>Create/update payload for an article.</summary>
public sealed record BlogPostModel
{
    public string Title { get; init; } = string.Empty;
    public string Slug { get; init; } = string.Empty;
    public string Excerpt { get; init; } = string.Empty;
    public string Category { get; init; } = string.Empty;
    public PostStatus Status { get; init; } = PostStatus.Draft;
    public ContentLanguage Language { get; init; } = ContentLanguage.En;
    public DateTime? PublishedAt { get; init; }
    public string? SeoTitle { get; init; }
    public string? SeoDescription { get; init; }
    /// <summary>Article body in Markdown.</summary>
    public string Content { get; init; } = string.Empty;
    public string? CoverImageUrl { get; init; }
    public string? CoverImageAlt { get; init; }
    public string? AuthorName { get; init; }
    public List<string> Tags { get; init; } = new();
    /// <summary>Legacy body; only used when <see cref="Content"/> is empty.</summary>
    public List<BlogSection> Sections { get; init; } = new();
}

public static class BlogMappings
{
    public static readonly Expression<Func<BlogPost, BlogPostDto>> ToDto = p => new BlogPostDto(
        p.Id, p.Slug, p.Title, p.Excerpt, p.Category, p.Status, p.Language, p.PublishedAt, p.Views, p.AuthorId,
        p.SeoTitle, p.SeoDescription, p.Sections, p.CreatedAt, p.UpdatedAt,
        p.Content, p.CoverImageUrl, p.CoverImageAlt, p.AuthorName, p.Tags);

    public static readonly Expression<Func<BlogPost, BlogPostSummaryDto>> ToSummary = p => new BlogPostSummaryDto(
        p.Id, p.Slug, p.Title, p.Excerpt, p.Category, p.Language, p.PublishedAt, p.Views);

    private static readonly Func<BlogPost, BlogPostDto> Compiled = ToDto.Compile();
    public static BlogPostDto Map(BlogPost p) => Compiled(p);

    /// <summary>Trims, de-duplicates (case-insensitive) and drops empty tags.</summary>
    public static List<string> CleanTags(IEnumerable<string>? tags) =>
        (tags ?? Enumerable.Empty<string>()).Select(t => t.Replace(",", " ").Trim()).Where(t => t.Length > 0)
            .DistinctBy(t => t.ToLowerInvariant()).ToList();

    /// <summary>Markdown body for a model: Content, or the legacy sections converted.</summary>
    public static string ContentOf(BlogPostModel m) =>
        string.IsNullOrWhiteSpace(m.Content) ? BlogPost.SectionsToMarkdown(m.Sections) : m.Content.Trim();

    /// <summary>
    /// Allowed featured-image references: an uploaded file ("/media/{guid}") or an absolute https URL.
    /// Anything else (javascript:, data:, http:, relative paths) is rejected.
    /// </summary>
    public static bool IsSafeImageUrl(string? url)
    {
        if (string.IsNullOrWhiteSpace(url)) return true;
        url = url.Trim();
        if (url.StartsWith("/media/", StringComparison.Ordinal))
            return Guid.TryParse(url["/media/".Length..], out _);
        return Uri.TryCreate(url, UriKind.Absolute, out var u) && u.Scheme == Uri.UriSchemeHttps;
    }

    public static string Slugify(string value)
    {
        var chars = value.Trim().ToLowerInvariant()
            .Select(c => char.IsLetterOrDigit(c) ? c : '-').ToArray();
        var slug = new string(chars);
        while (slug.Contains("--")) slug = slug.Replace("--", "-");
        return slug.Trim('-');
    }
}
