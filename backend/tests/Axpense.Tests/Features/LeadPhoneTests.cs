using Axpense.Core.Features.Leads;
namespace Axpense.Tests.Features;
public class LeadPhoneTests
{
    [Theory]
    [InlineData("٠١٠٠١٢٣٤٥٦٧", "EG", "+201001234567")]
    [InlineData("0551234567", "SA", "+966551234567")]
    [InlineData("+971 50 123 4567", "AE", "+971501234567")]
    [InlineData("۰۱۰۰۱۲۳۴۵۶۷", "EG", "+201001234567")]
    public void Valid_numbers_are_normalized(string raw, string region, string expected)
    {
        Assert.True(LeadPhone.TryNormalize(raw, region, out var result));
        Assert.Equal(expected, result);
    }
    [Theory]
    [InlineData("", "EG")]
    [InlineData("12345", "EG")]
    [InlineData("+966551234567", "EG")]
    [InlineData("+966551234567", "AE")]
    [InlineData("+971501234567", "SA")]
    [InlineData("+201001234567", "ZZ")]
    public void Invalid_numbers_or_mismatched_countries_are_rejected(string phone, string region) =>
        Assert.False(LeadPhone.TryNormalize(phone, region, out _));
    [Theory]
    [InlineData(null, true)]
    [InlineData("", true)]
    [InlineData("person@example.test", true)]
    [InlineData("not-an-email", false)]
    public void Email_is_optional_but_valid_when_present(string? email, bool valid)
    {
        var result = new SubmitLeadValidator().Validate(new SubmitLeadCommand(new SubmitLeadModel { Name="Test", Company="Test Co", Phone="01001234567", PhoneRegion="EG", FleetSize="1-10", Email=email }));
        Assert.Equal(valid, result.IsValid);
    }
}
