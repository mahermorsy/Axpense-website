using System.Text;
using PhoneNumbers;
namespace Axpense.Core.Features.Leads;
public static class LeadPhone
{
    public static bool TryNormalize(string? input, string? region, out string normalized)
    {
        normalized = "";
        if (string.IsNullOrWhiteSpace(input) || input.Length > 40 || string.IsNullOrWhiteSpace(region)) return false;
        var raw = new StringBuilder();
        foreach (var c in input.Trim())
        {
            if (c >= '\u0660' && c <= '\u0669') raw.Append((char)('0' + c - '\u0660'));
            else if (c >= '\u06f0' && c <= '\u06f9') raw.Append((char)('0' + c - '\u06f0'));
            else if (c >= '0' && c <= '9') raw.Append(c);
            else if (c == '+' && raw.Length == 0) raw.Append(c);
            else if (char.IsWhiteSpace(c) || c is '-' or '(' or ')') continue;
            else return false;
        }
        var util = PhoneNumberUtil.GetInstance();
        var selected = region.Trim().ToUpperInvariant();
        if (!util.GetSupportedRegions().Contains(selected)) return false;
        try { var number = util.Parse(raw.ToString(), selected); if (!util.IsValidNumberForRegion(number, selected)) return false; normalized = util.Format(number, PhoneNumberFormat.E164); return true; }
        catch (NumberParseException) { return false; }
    }
}
