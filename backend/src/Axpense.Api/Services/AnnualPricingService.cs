using System.Net.Http.Json;
using System.Text.Json;

namespace Axpense.Api.Services;

public sealed class AnnualPricingService(IHttpClientFactory clients, IConfiguration config)
{
    public const decimal EgyptAnnual = 600m;
    public const decimal ReferenceAnnual = 55m;
    private static readonly HashSet<string> Allowed = new(StringComparer.Ordinal) { "EGP", "USD", "SAR", "AED", "QAR", "KWD", "BHD", "OMR", "EUR" };
    public async Task<object?> Quote(string currency, int vehicles, CancellationToken ct)
    {
        currency = currency.Trim().ToUpperInvariant();
        if (!Allowed.Contains(currency) || vehicles < 1 || vehicles > 1_000_000) throw new ArgumentException("Invalid currency or vehicle count.");
        decimal raw = currency == "EGP" ? EgyptAnnual : ReferenceAnnual;
        string status = "fixed"; string? updatedAt = null;
        if (currency != "EGP" && currency != "USD")
        {
            var url = config["ExchangeRates:SnapshotUrl"];
            if (string.IsNullOrWhiteSpace(url)) return null;
            try
            {
                var client = clients.CreateClient(); client.Timeout = TimeSpan.FromSeconds(7);
                var response = await client.GetFromJsonAsync<JsonElement>(url, ct);
                if (response.ValueKind != JsonValueKind.Object || !response.TryGetProperty("snapshot", out var snap) || snap.ValueKind != JsonValueKind.Object ||
                    !snap.TryGetProperty("base", out var baseCode) || baseCode.ValueKind != JsonValueKind.String || baseCode.GetString() != "USD" ||
                    !snap.TryGetProperty("updatedAt", out var updated) || updated.ValueKind != JsonValueKind.String || !DateTimeOffset.TryParse(updated.GetString(), out var when) || when > DateTimeOffset.UtcNow ||
                    !snap.TryGetProperty("rates", out var rates) || rates.ValueKind != JsonValueKind.Object || !rates.TryGetProperty(currency, out var rate) || rate.ValueKind != JsonValueKind.Number || !rate.TryGetDecimal(out var value) || value <= 0) return null;
                raw *= value; updatedAt = updated.GetString();
                var next = when.AddDays(1);
                if (snap.TryGetProperty("nextUpdateAt", out var nextElement) && (nextElement.ValueKind != JsonValueKind.String || !DateTimeOffset.TryParse(nextElement.GetString(), out next))) return null;
                if (next < when) return null;
                var source = response.TryGetProperty("source", out var sourceElement) && sourceElement.ValueKind == JsonValueKind.String ? sourceElement.GetString() : null;
                status = source == "stale-cache" || DateTimeOffset.UtcNow > next.AddHours(3) ? "stale" : "current";
            }
            catch (HttpRequestException) { return null; }
            catch (TaskCanceledException) when (!ct.IsCancellationRequested) { return null; }
            catch (JsonException) { return null; }
            catch (OverflowException) { return null; }
        }
        if (raw > decimal.MaxValue / vehicles) return null;
        var decimals = currency is "KWD" or "BHD" or "OMR" ? 3 : currency == "EGP" ? 0 : 2;
        var unit = Math.Round(raw, decimals, MidpointRounding.AwayFromZero);
        var total = Math.Round(raw * vehicles, decimals, MidpointRounding.AwayFromZero);
        return new { currency, vehicles, billing = "annual", isCustom = false, pricePerVehicleAnnual = unit, annualTotal = total, amountDue = total, rateStatus = status, updatedAt };
    }
}
