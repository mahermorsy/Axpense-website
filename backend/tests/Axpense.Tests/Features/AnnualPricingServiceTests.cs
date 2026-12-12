using System.Net;
using System.Text;
using Axpense.Api.Controllers;
using Axpense.Api.Services;
using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.Configuration;

namespace Axpense.Tests.Features;

public sealed class AnnualPricingServiceTests
{
    private sealed class FixtureHandler(string json) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StringContent(json, Encoding.UTF8, "application/json") });
    }
    private sealed class FixtureFactory(string json) : IHttpClientFactory
    {
        public HttpClient CreateClient(string name) => new(new FixtureHandler(json));
    }
    private static AnnualPricingService Service(string json) => new(new FixtureFactory(json),
        new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?> { ["ExchangeRates:SnapshotUrl"] = "http://fixture.test/rates" }).Build());

    [Theory]
    [InlineData("not-json")]
    [InlineData("null")]
    [InlineData("[]")]
    [InlineData("{\"snapshot\":null}")]
    [InlineData("{\"snapshot\":{\"base\":1}}")]
    [InlineData("{\"snapshot\":{\"base\":\"USD\",\"updatedAt\":42}}")]
    [InlineData("{\"snapshot\":{\"base\":\"USD\",\"updatedAt\":\"2020-01-01T00:00:00Z\",\"rates\":[]}}")]
    [InlineData("{\"snapshot\":{\"base\":\"USD\",\"updatedAt\":\"2020-01-01T00:00:00Z\",\"rates\":{\"SAR\":\"3.75\"}}}")]
    [InlineData("{\"snapshot\":{\"base\":\"USD\",\"updatedAt\":\"2020-01-01T00:00:00Z\",\"nextUpdateAt\":42,\"rates\":{\"SAR\":3.75}}}")]
    public async Task Invalid_snapshots_return_clear_503(string json)
    {
        var controller = new PublicController(null!, Service(json));
        var result = await controller.Quote("SAR", 10);
        var error = Assert.IsType<ObjectResult>(result);
        Assert.Equal(503, error.StatusCode);
        Assert.Equal("rate_unavailable", error.Value!.GetType().GetProperty("code")!.GetValue(error.Value));
    }

    [Fact]
    public async Task Excessive_rate_returns_unavailable_without_overflow()
    {
        var service = Service("{\"snapshot\":{\"base\":\"USD\",\"updatedAt\":\"2020-01-01T00:00:00Z\",\"rates\":{\"SAR\":1e25}}}");
        Assert.Null(await service.Quote("SAR", 1000000, default));
    }
    [Fact]
    public async Task Valid_rates_and_fixed_prices_remain_available()
    {
        var service = Service("{\"snapshot\":{\"base\":\"USD\",\"updatedAt\":\"2020-01-01T00:00:00Z\",\"rates\":{\"SAR\":3.75}},\"source\":\"stale-cache\"}");
        var quote = await service.Quote("SAR", 10, default);
        Assert.NotNull(quote);
        Assert.Equal(2062.5m, quote.GetType().GetProperty("annualTotal")!.GetValue(quote));
        Assert.NotNull(await Service("null").Quote("EGP", 10, default));
        Assert.NotNull(await Service("null").Quote("USD", 10, default));
    }
}
