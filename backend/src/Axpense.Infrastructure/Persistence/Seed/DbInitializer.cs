using System.Text.Json;
using System.Text.Json.Serialization;
using Axpense.Core.Common.Security;
using Axpense.Domain.Entities;
using Axpense.Domain.Enums;
using Axpense.Infrastructure.Identity;
using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Logging;

namespace Axpense.Infrastructure.Persistence.Seed;

public static class DbInitializer
{
    private static readonly JsonSerializerOptions Json = new()
    {
        PropertyNameCaseInsensitive = true,
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.SnakeCaseLower) },
    };

    /// <summary>
    /// Applies migrations (or creates the schema if the project has none yet), then seeds
    /// roles, the first admin, and — optionally — the website's existing blog posts and FAQs.
    /// </summary>
    public static async Task InitialiseDatabaseAsync(this IServiceProvider services, CancellationToken ct = default)
    {
        using var scope = services.CreateScope();
        var sp = scope.ServiceProvider;
        var db = sp.GetRequiredService<AppDbContext>();
        var config = sp.GetRequiredService<IConfiguration>();
        var logger = sp.GetRequiredService<ILoggerFactory>().CreateLogger("DbInitializer");

        if (db.Database.IsRelational() && db.Database.GetMigrations().Any())
        {
            logger.LogInformation("Applying migrations…");
            await db.Database.MigrateAsync(ct);
        }
        else
        {
            logger.LogWarning("No EF migrations found — creating schema with EnsureCreated. Add an initial migration before production.");
            await db.Database.EnsureCreatedAsync(ct);
        }

        // Roles
        var roleManager = sp.GetRequiredService<RoleManager<ApplicationRole>>();
        foreach (var role in Roles.All)
            if (!await roleManager.RoleExistsAsync(role))
                await roleManager.CreateAsync(new ApplicationRole(role));

        // First admin (only when the database has no users)
        var userManager = sp.GetRequiredService<UserManager<ApplicationUser>>();
        var email = config["Seed:AdminEmail"];
        var password = config["Seed:AdminPassword"];
        if (!await userManager.Users.AnyAsync(ct) && !string.IsNullOrWhiteSpace(email) && !string.IsNullOrWhiteSpace(password))
        {
            var admin = new ApplicationUser
            {
                UserName = email, Email = email, EmailConfirmed = true,
                FullName = config["Seed:AdminName"] ?? "Administrator",
                Status = UserStatus.Active, CreatedAt = DateTime.UtcNow,
            };
            var created = await userManager.CreateAsync(admin, password);
            if (created.Succeeded)
            {
                await userManager.AddToRoleAsync(admin, Roles.Admin);
                logger.LogInformation("Seeded admin user {Email}", email);
            }
            else
            {
                logger.LogError("Could not seed admin: {Errors}", string.Join("; ", created.Errors.Select(e => e.Description)));
            }
        }

        // Website content (blog posts & FAQs) — only into empty tables.
        if (config.GetValue("Seed:WebsiteContent", true))
        {
            var dir = Path.Combine(AppContext.BaseDirectory, "Persistence", "Seed");
            var seedPosts = File.Exists(Path.Combine(dir, "blog-posts.json"))
                ? JsonSerializer.Deserialize<List<SeedPost>>(await File.ReadAllTextAsync(Path.Combine(dir, "blog-posts.json"), ct), Json) ?? new()
                : new List<SeedPost>();
            if (!await db.BlogPosts.IgnoreQueryFilters().AnyAsync(ct) && seedPosts.Count > 0)
            {
                db.BlogPosts.AddRange(seedPosts.Select(p => new BlogPost
                {
                    Slug = p.Slug, Title = p.Title, Excerpt = p.Excerpt, Category = p.Category,
                    Language = p.Language, Status = PostStatus.Published,
                    PublishedAt = DateTime.SpecifyKind(DateTime.Parse(p.PublishedAt), DateTimeKind.Utc),
                    Content = SeedContent(p), SeoTitle = p.SeoTitle, SeoDescription = p.SeoDescription,
                    AuthorName = p.AuthorName, Tags = p.Tags ?? new(),
                }));
            }
            else
            {
                await BackfillPostsAsync(db, seedPosts, ct);
            }
            if (!await db.Faqs.IgnoreQueryFilters().AnyAsync(ct) && File.Exists(Path.Combine(dir, "faqs.json")))
            {
                var faqs = JsonSerializer.Deserialize<List<SeedFaq>>(await File.ReadAllTextAsync(Path.Combine(dir, "faqs.json"), ct), Json) ?? new();
                db.Faqs.AddRange(faqs.Select(f => new Faq
                {
                    Page = f.Page, Language = f.Language, Question = f.Question, Answer = f.Answer, SortOrder = f.SortOrder, IsPublished = true,
                }));
            }
            // Pricing (per-vehicle tiers per currency) — generated from the website's content/pricing.ts.
            if (!await db.PricingCurrencies.IgnoreQueryFilters().AnyAsync(ct) && File.Exists(Path.Combine(dir, "pricing.json")))
            {
                var pricing = JsonSerializer.Deserialize<SeedPricing>(await File.ReadAllTextAsync(Path.Combine(dir, "pricing.json"), ct), Json);
                if (pricing is not null)
                {
                    var order = 0;
                    foreach (var c in pricing.Currencies)
                    {
                        db.PricingCurrencies.Add(new PricingCurrency
                        {
                            Code = c.Code, Symbol = c.Symbol, SymbolAr = c.SymbolAr, NameEn = c.Name.En, NameAr = c.Name.Ar, Flag = c.Flag,
                            Decimals = c.Decimals, AnnualDiscountPercent = c.AnnualDiscountPercent, IsDefault = c.Code == pricing.DefaultCurrency,
                            SortOrder = order++, IsActive = true,
                        });
                        db.PricingTiers.AddRange(c.Tiers.Select(t => new PricingTier
                        {
                            CurrencyCode = c.Code, MinVehicles = t.Min, MaxVehicles = t.Max, MonthlyPricePerVehicle = t.Monthly,
                            ExampleVehicles = t.Example, IsActive = true,
                        }));
                    }
                }
            }
            await db.SaveChangesAsync(ct);
        }
    }

    /// <summary>
    /// Articles saved before the Markdown editor have an empty <see cref="BlogPost.Content"/>.
    /// Fill it (and the SEO fields, author and tags the first import left out) so the website
    /// can read everything from the database. Rows already saved with the editor are not touched.
    /// </summary>
    private static async Task BackfillPostsAsync(AppDbContext db, List<SeedPost> seed, CancellationToken ct)
    {
        var legacy = await db.BlogPosts.Where(p => p.Content == "").ToListAsync(ct);
        foreach (var post in legacy)
        {
            var s = seed.FirstOrDefault(x => x.Slug == post.Slug && x.Language == post.Language);
            post.Content = post.Sections.Count > 0 ? BlogPost.SectionsToMarkdown(post.Sections) : s is null ? "" : SeedContent(s);
            if (s is null) continue;
            post.SeoTitle ??= s.SeoTitle;
            post.SeoDescription ??= s.SeoDescription;
            post.AuthorName ??= s.AuthorName;
            if (post.Tags.Count == 0 && s.Tags is { Count: > 0 }) post.Tags = s.Tags;
        }
    }

    private static string SeedContent(SeedPost p) =>
        string.IsNullOrWhiteSpace(p.Content) ? BlogPost.SectionsToMarkdown(p.Sections ?? new()) : p.Content;

    private sealed record SeedPost(string Slug, string Title, string Excerpt, string Category, ContentLanguage Language, string PublishedAt,
        List<BlogSection>? Sections, string? Content, string? SeoTitle, string? SeoDescription, string? AuthorName, List<string>? Tags);
    private sealed record SeedName(string En, string Ar);
    private sealed record SeedTier(int Min, int? Max, decimal? Monthly, int? Example);
    private sealed record SeedCurrency(string Code, string Flag, string Symbol, string SymbolAr, SeedName Name, int Decimals, decimal AnnualDiscountPercent, List<SeedTier> Tiers);
    private sealed record SeedPricing(string DefaultCurrency, List<SeedCurrency> Currencies);
    private sealed record SeedFaq(string Page, ContentLanguage Language, string Question, string Answer, int SortOrder);
}
