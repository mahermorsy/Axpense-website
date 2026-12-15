using Axpense.Api.Infrastructure;
using Axpense.Infrastructure.Persistence;
using Microsoft.EntityFrameworkCore;
using Axpense.Core.Features.Blog;
using Axpense.Core.Features.Faqs;
using Axpense.Core.Features.Leads;
using Axpense.Core.Features.Media;
using Axpense.Core.Features.Pricing;
using Axpense.Domain.Enums;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.OutputCaching;
using Microsoft.AspNetCore.RateLimiting;

namespace Axpense.Api.Controllers;

/// <summary>Anonymous endpoints used by the public website.</summary>
[Route("api/public"), AllowAnonymous]
public sealed class PublicController(AppDbContext db, Axpense.Api.Services.AnnualPricingService annualPricing) : ApiControllerBase
{
    /// <summary>Website contact/demo form. Rate-limited per IP.</summary>
    [HttpPost("leads"), EnableRateLimiting("leads")]
    public async Task<IActionResult> SubmitLead(SubmitLeadModel model, CancellationToken ct)
    {
        async Task<IActionResult?> Existing()
        {
            if (model.SubmissionId is not { } id || id == Guid.Empty) return null;
            var lead = await db.Leads.IgnoreQueryFilters().AsNoTracking().FirstOrDefaultAsync(x => x.Id == id, ct);
            if (lead is null) return null;
            return string.Equals(lead.Email, model.Email?.Trim() ?? string.Empty, StringComparison.OrdinalIgnoreCase)
                && LeadPhone.TryNormalize(model.Phone, model.PhoneRegion, out var normalizedPhone)
                && string.Equals(lead.Phone, normalizedPhone, StringComparison.Ordinal)
                && string.Equals(lead.Name, model.Name.Trim(), StringComparison.Ordinal)
                && string.Equals(lead.Company, model.Company.Trim(), StringComparison.Ordinal)
                && string.Equals(lead.FleetSize, model.FleetSize?.Trim(), StringComparison.Ordinal)
                ? Ok(new { id, duplicate = true }) : Conflict(new { code = "submission_conflict" });
        }
        if (await Existing() is { } existing) return existing;
        try
        {
            return (await Sender.Send(new SubmitLeadCommand(model), ct)).ToActionResult(this, lead => StatusCode(StatusCodes.Status201Created, new { id = lead.Id }));
        }
        catch (DbUpdateException) when (model.SubmissionId.HasValue)
        {
            if (await Existing() is { } concurrent) return concurrent;
            throw;
        }
    }

    [HttpGet("blog"), OutputCache(Duration = 60, Tags = new[] { BlogCache.Tag })]
    public async Task<IActionResult> Posts([FromQuery] ContentLanguage language = ContentLanguage.En, CancellationToken ct = default) =>
        (await Sender.Send(new GetPublishedPostsQuery(language), ct)).ToActionResult(this);

    [HttpGet("blog/{slug}"), OutputCache(Duration = 60, Tags = new[] { BlogCache.Tag })]
    public async Task<IActionResult> Post(string slug, [FromQuery] ContentLanguage language = ContentLanguage.En, CancellationToken ct = default) =>
        (await Sender.Send(new GetPublishedPostBySlugQuery(slug, language), ct)).ToActionResult(this);

    [HttpPost("blog/{slug}/view"), EnableRateLimiting("views")]
    public async Task<IActionResult> View(string slug, [FromQuery] ContentLanguage language = ContentLanguage.En, CancellationToken ct = default) =>
        (await Sender.Send(new RegisterPostViewCommand(slug, language), ct)).ToActionResult(this, v => Ok(new { views = v }));

    [HttpGet("media/{id:guid}")]
    public async Task<IActionResult> Media(Guid id, CancellationToken ct)
    {
        var result = await Sender.Send(new GetMediaQuery(id), ct);
        if (!result.IsSuccess) return result.ToActionResult(this);
        Response.Headers.CacheControl = "public, max-age=31536000, immutable";
        Response.Headers.XContentTypeOptions = "nosniff";
        Response.Headers.ContentSecurityPolicy = "default-src 'none'; sandbox";
        return File(result.Value!.Data, result.Value.ContentType);
    }

    [HttpGet("faqs"), OutputCache(Duration = 60)]
    public async Task<IActionResult> Faqs([FromQuery] string page = "home", [FromQuery] ContentLanguage language = ContentLanguage.En, CancellationToken ct = default) =>
        (await Sender.Send(new GetPublicFaqsQuery(page, language), ct)).ToActionResult(this);

    /// <summary>Vehicle-based pricing for the website (same shape as its PricingConfig).</summary>
    [HttpGet("pricing"), OutputCache(Duration = 60)]
    public IActionResult Pricing() => Ok(new PublicPricingDto(1, 1_000_000, "USD", DateTime.UtcNow.ToString("yyyy-MM-dd"), new List<PublicCurrencyDto>
    {
        new("EGP", "🇪🇬", "EGP", "ج.م", new PublicNameDto("Egyptian Pound", "جنيه مصري"), 0, 0, new List<PublicTierDto> { new(1, 1_000_000, Axpense.Api.Services.AnnualPricingService.EgyptAnnual / 12m, 10) }),
        new("USD", "🌐", "$", "$", new PublicNameDto("US Dollar", "دولار أمريكي"), 2, 0, new List<PublicTierDto> { new(1, 1_000_000, Axpense.Api.Services.AnnualPricingService.ReferenceAnnual / 12m, 10) }),
    }));

    /// <summary>Price for a fleet size, e.g. /api/public/pricing/quote?currency=EGP&amp;vehicles=25&amp;billing=annual.</summary>
    [HttpGet("pricing/quote")]
    public async Task<IActionResult> Quote([FromQuery] string currency = "USD", [FromQuery] int vehicles = 1, CancellationToken ct = default)
    {
        try
        {
            var quote = await annualPricing.Quote(currency, vehicles, ct);
            return quote is null ? StatusCode(503, new { code = "rate_unavailable" }) : Ok(quote);
        }
        catch (ArgumentException) { return BadRequest(new { code = "invalid_quote" }); }
    }
}
