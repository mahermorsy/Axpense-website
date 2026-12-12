using System.Linq.Expressions;
using Axpense.Core.Abstractions;
using Axpense.Core.Common.Cqrs;
using Axpense.Core.Common.Results;
using Axpense.Domain.Entities;
using Axpense.Domain.Enums;

namespace Axpense.Core.Features.Blog;

public sealed record GetPostsQuery : PagedQuery<BlogPostDto>
{
    public PostStatus? Status { get; init; }
    public ContentLanguage? Language { get; init; }
}

public sealed class GetPostsHandler(IUnitOfWork uow, IQueryableExecutor executor)
    : PagedQueryHandler<GetPostsQuery, BlogPost, BlogPostDto>(uow, executor)
{
    protected override Expression<Func<BlogPost, BlogPostDto>> Projection => BlogMappings.ToDto;

    protected override IQueryable<BlogPost> Filter(IQueryable<BlogPost> q, GetPostsQuery r)
    {
        if (r.Status.HasValue) q = q.Where(p => p.Status == r.Status);
        if (r.Language.HasValue) q = q.Where(p => p.Language == r.Language);
        if (!string.IsNullOrWhiteSpace(r.Search))
        {
            var s = r.Search.Trim().ToLower();
            q = q.Where(p => p.Title.ToLower().Contains(s) || p.Slug.Contains(s) || p.Category.ToLower().Contains(s)
                || (p.AuthorName != null && p.AuthorName.ToLower().Contains(s)));
        }
        return q;
    }

    protected override IQueryable<BlogPost> Sort(IQueryable<BlogPost> q, GetPostsQuery r) =>
        q.OrderByDescending(p => p.UpdatedAt ?? p.CreatedAt);
}

public sealed record GetPostByIdQuery(Guid Id) : GetByIdQuery<BlogPostDto>(Id);

public sealed class GetPostByIdHandler(IUnitOfWork uow, IQueryableExecutor executor)
    : GetByIdQueryHandler<GetPostByIdQuery, BlogPost, BlogPostDto>(uow, executor)
{
    protected override Expression<Func<BlogPost, BlogPostDto>> Projection => BlogMappings.ToDto;
}

// ----- Public (website) -----
/// <summary>
/// Live articles for the website: published, publish date reached, newest first. Returns the
/// full article (Markdown included) so the site builds listings, pages and the sitemap from it.
/// </summary>
public sealed record GetPublishedPostsQuery(ContentLanguage Language) : IQuery<List<BlogPostDto>>;

public sealed class GetPublishedPostsHandler(IUnitOfWork uow, IQueryableExecutor executor, IDateTimeProvider clock)
    : IQueryHandler<GetPublishedPostsQuery, List<BlogPostDto>>
{
    public async Task<Result<List<BlogPostDto>>> Handle(GetPublishedPostsQuery request, CancellationToken ct)
    {
        var now = clock.UtcNow;
        return await executor.ToListAsync(uow.Repository<BlogPost>().Query()
            .Where(p => p.Status == PostStatus.Published && p.Language == request.Language && (p.PublishedAt == null || p.PublishedAt <= now))
            .OrderByDescending(p => p.PublishedAt)
            .Select(BlogMappings.ToDto), ct);
    }
}

public sealed record GetPublishedPostBySlugQuery(string Slug, ContentLanguage Language) : IQuery<BlogPostDto>;

public sealed class GetPublishedPostBySlugHandler(IUnitOfWork uow, IQueryableExecutor executor, IDateTimeProvider clock)
    : IQueryHandler<GetPublishedPostBySlugQuery, BlogPostDto>
{
    public async Task<Result<BlogPostDto>> Handle(GetPublishedPostBySlugQuery request, CancellationToken ct)
    {
        var now = clock.UtcNow;
        var post = await executor.FirstOrDefaultAsync(uow.Repository<BlogPost>().Query()
            .Where(p => p.Slug == request.Slug && p.Language == request.Language && p.Status == PostStatus.Published
                && (p.PublishedAt == null || p.PublishedAt <= now))
            .Select(BlogMappings.ToDto), ct);
        return post is null ? Error.NotFound(nameof(BlogPost), request.Slug) : Result<BlogPostDto>.Success(post);
    }
}
