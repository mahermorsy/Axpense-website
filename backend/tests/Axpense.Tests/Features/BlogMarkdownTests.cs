using Axpense.Core.Common.Results;
using Axpense.Core.Features.Blog;
using Axpense.Core.Features.Media;
using Axpense.Domain.Entities;
using Axpense.Domain.Enums;
using Axpense.Tests.Fakes;
using SkiaSharp;

namespace Axpense.Tests.Features;

public class BlogMarkdownTests
{
    private readonly InMemoryUnitOfWork _uow = new();
    private readonly SyncQueryableExecutor _exec = new();
    private readonly FixedClock _clock = new(new DateTime(2026, 10, 20, 10, 0, 0, DateTimeKind.Utc));

    private static BlogPostModel Model(PostStatus status = PostStatus.Published) => new()
    {
        Title = "Fleet costs", Slug = "fleet-costs", Excerpt = "Short", Category = "fleet-costs", Status = status,
        Content = "## Intro\n\nSome **bold** text.\n\n| a | b |\n|---|---|\n| 1 | 2 |",
        CoverImageUrl = $"/media/{Guid.NewGuid()}", CoverImageAlt = "A truck",
        AuthorName = " Axpense Team ", Tags = new() { "fleet", " Fleet ", "", "cost, per km" },
    };

    [Fact]
    public async Task Create_keeps_the_markdown_and_the_new_fields()
    {
        var m = Model();
        var result = await new CreatePostHandler(_uow, _exec, new FakeCurrentUser(), _clock).Handle(new CreatePostCommand(m), default);

        Assert.True(result.IsSuccess);
        var dto = result.Value!;
        Assert.Equal(m.Content, dto.Content);               // Markdown preserved exactly
        Assert.Equal(m.CoverImageUrl, dto.CoverImageUrl);
        Assert.Equal("A truck", dto.CoverImageAlt);
        Assert.Equal("Axpense Team", dto.AuthorName);
        Assert.Equal(new[] { "fleet", "cost  per km" }, dto.Tags); // trimmed, de-duplicated, no commas
        Assert.Empty(dto.Sections);
    }

    [Fact]
    public async Task Update_replaces_content_and_can_remove_the_image()
    {
        var created = (await new CreatePostHandler(_uow, _exec, new FakeCurrentUser(), _clock).Handle(new CreatePostCommand(Model()), default)).Value!;
        var updated = await new UpdatePostHandler(_uow, _exec, _clock).Handle(
            new UpdatePostCommand(created.Id, Model() with { Content = "# New", CoverImageUrl = null, CoverImageAlt = "" }), default);

        Assert.True(updated.IsSuccess);
        Assert.Equal("# New", updated.Value!.Content);
        Assert.Null(updated.Value.CoverImageUrl);
        Assert.Null(updated.Value.CoverImageAlt);
    }

    [Fact]
    public void Legacy_sections_become_markdown()
    {
        var md = BlogPost.SectionsToMarkdown(new[]
        {
            new BlogSection { Heading = "Quick answer", Body = "Short answer." },
            new BlogSection { Heading = "Details", Body = "- one\n- two" },
        });
        Assert.Equal("## Quick answer\n\nShort answer.\n\n## Details\n\n- one\n- two", md);
        // A model that only has legacy sections is saved as Markdown.
        Assert.Equal(md, BlogMappings.ContentOf(new BlogPostModel { Sections = new()
        {
            new BlogSection { Heading = "Quick answer", Body = "Short answer." },
            new BlogSection { Heading = "Details", Body = "- one\n- two" },
        } }));
    }

    [Theory]
    [InlineData("javascript:alert(1)", false)]
    [InlineData("data:image/png;base64,AAAA", false)]
    [InlineData("http://example.com/a.png", false)]
    [InlineData("/media/not-a-guid", false)]
    [InlineData("/etc/passwd", false)]
    [InlineData("https://cdn.example.com/a.png", true)]
    [InlineData("", true)]
    public void Only_uploaded_or_https_images_are_allowed(string url, bool ok)
    {
        Assert.Equal(ok, BlogMappings.IsSafeImageUrl(url));
        var model = Model() with { CoverImageUrl = url };
        Assert.Equal(ok, new CreatePostValidator().Validate(new CreatePostCommand(model)).IsValid);
    }

    [Fact]
    public void Publishing_needs_content_and_alt_text_for_the_image()
    {
        var v = new CreatePostValidator();
        Assert.False(v.Validate(new CreatePostCommand(Model() with { Content = "  ", Sections = new() })).IsValid);
        Assert.True(v.Validate(new CreatePostCommand(Model(PostStatus.Draft) with { Content = "", Sections = new() })).IsValid);
        Assert.False(v.Validate(new CreatePostCommand(Model() with { CoverImageAlt = "" })).IsValid);
        Assert.True(v.Validate(new CreatePostCommand(Model(PostStatus.Draft) with { CoverImageAlt = "" })).IsValid);
    }

    [Fact]
    public async Task Public_queries_hide_drafts_and_scheduled_posts()
    {
        var posts = _uow.Set<BlogPost>();
        posts.Add(new BlogPost { Slug = "live", Title = "Live", Status = PostStatus.Published, Language = ContentLanguage.En, PublishedAt = _clock.UtcNow.AddDays(-1), Content = "x" });
        posts.Add(new BlogPost { Slug = "draft", Title = "Draft", Status = PostStatus.Draft, Language = ContentLanguage.En, Content = "x" });
        posts.Add(new BlogPost { Slug = "later", Title = "Later", Status = PostStatus.Published, Language = ContentLanguage.En, PublishedAt = _clock.UtcNow.AddDays(3), Content = "x" });

        var list = await new GetPublishedPostsHandler(_uow, _exec, _clock).Handle(new GetPublishedPostsQuery(ContentLanguage.En), default);
        Assert.Equal(new[] { "live" }, list.Value!.Select(p => p.Slug));

        var bySlug = new GetPublishedPostBySlugHandler(_uow, _exec, _clock);
        Assert.True((await bySlug.Handle(new GetPublishedPostBySlugQuery("live", ContentLanguage.En), default)).IsSuccess);
        Assert.Equal(ErrorType.NotFound, (await bySlug.Handle(new GetPublishedPostBySlugQuery("draft", ContentLanguage.En), default)).Error!.Type);
        Assert.Equal(ErrorType.NotFound, (await bySlug.Handle(new GetPublishedPostBySlugQuery("later", ContentLanguage.En), default)).Error!.Type);
    }
}

public class MediaTests
{
    private readonly InMemoryUnitOfWork _uow = new();
    private readonly SyncQueryableExecutor _exec = new();

    private static byte[] ImageBytes(SKEncodedImageFormat format)
    {
        using var bitmap = new SKBitmap(2, 2);
        using var image = SKImage.FromBitmap(bitmap);
        using var data = image.Encode(format, 90);
        return data.ToArray();
    }
    private static readonly byte[] Png = ImageBytes(SKEncodedImageFormat.Png);
    private static readonly byte[] Jpg = ImageBytes(SKEncodedImageFormat.Jpeg);
    private static readonly byte[] Webp = ImageBytes(SKEncodedImageFormat.Webp);

    [Fact]
    public async Task Truncated_image_signature_is_rejected()
    {
        var truncated = Png.Take(8).ToArray();
        var result = await new UploadMediaHandler(_uow).Handle(new UploadMediaCommand("truncated.png", truncated), default);
        Assert.Equal(ErrorType.Validation, result.Error!.Type);
    }
    [Fact]
    public async Task Valid_images_are_stored_and_served()
    {
        foreach (var (bytes, type) in new[] { (Png, "image/png"), (Jpg, "image/jpeg"), (Webp, "image/webp") })
        {
            var up = await new UploadMediaHandler(_uow).Handle(new UploadMediaCommand("../../My Photo!.png", bytes), default);
            Assert.True(up.IsSuccess);
            Assert.Equal(type, up.Value!.ContentType);
            Assert.Equal($"/media/{up.Value.Id}", up.Value.Url);
            Assert.Equal("MyPhoto.png", up.Value.FileName); // path and odd characters stripped

            var get = await new GetMediaHandler(_uow, _exec).Handle(new GetMediaQuery(up.Value.Id), default);
            Assert.Equal(bytes, get.Value!.Data);
            Assert.Equal(type, get.Value.ContentType);
        }
    }

    [Fact]
    public async Task Non_images_and_large_files_are_rejected()
    {
        var handler = new UploadMediaHandler(_uow);
        var svg = "<svg onload=alert(1)>"u8.ToArray();
        var html = "<html><script>alert(1)</script>"u8.ToArray();
        var gif = "GIF89a"u8.ToArray();
        foreach (var bad in new[] { svg, html, gif, Array.Empty<byte>() })
            Assert.Equal(ErrorType.Validation, (await handler.Handle(new UploadMediaCommand("x.png", bad), default)).Error!.Type);

        var big = new byte[MediaRules.MaxBytes + 1];
        Png.CopyTo(big, 0);
        Assert.Equal(ErrorType.Validation, (await handler.Handle(new UploadMediaCommand("big.png", big), default)).Error!.Type);
        Assert.Empty(_uow.Set<MediaFile>());
    }

    [Fact]
    public async Task Unknown_media_is_not_found()
    {
        var get = await new GetMediaHandler(_uow, _exec).Handle(new GetMediaQuery(Guid.NewGuid()), default);
        Assert.Equal(ErrorType.NotFound, get.Error!.Type);
    }
}
