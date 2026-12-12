-- INCOMPLETE FOR CURRENT FX REQUIREMENTS: non-base currencies retain their existing prices; do not use for deployment until live FX integration and market selection are complete.
-- Manual operation only. Back up and verify the target database before use.
-- SQLCMD variables are mandatory: -v ExpectedDatabase="..." Apply="0" (preview)
-- or Apply="1" (commit). Always inspect the target and preview before applying.
SET NOCOUNT ON;
SET XACT_ABORT ON;
SET QUOTED_IDENTIFIER ON;
IF DB_NAME() <> N'$(ExpectedDatabase)' THROW 50000, 'Unexpected database; stopped.', 1;
IF N'$(Apply)' NOT IN (N'0', N'1') THROW 50001, 'Apply must be 0 or 1.', 1;

SELECT Code, NameEn, AnnualDiscountPercent, IsDefault, IsActive FROM dbo.PricingCurrencies WHERE IsDeleted=0 ORDER BY Code;
SELECT CurrencyCode, MinVehicles, MaxVehicles, MonthlyPricePerVehicle, IsActive FROM dbo.PricingTiers WHERE IsDeleted=0 ORDER BY CurrencyCode, MinVehicles;

BEGIN TRANSACTION;
-- Preserve all other currency records; live conversion integration is still required.
UPDATE dbo.PricingCurrencies SET IsDefault=0, UpdatedAt=SYSUTCDATETIME() WHERE IsDeleted=0 AND IsDefault=1;
IF NOT EXISTS(SELECT 1 FROM dbo.PricingCurrencies WHERE Code='EGP' AND IsDeleted=0)
  INSERT dbo.PricingCurrencies(Id,Code,Symbol,SymbolAr,NameEn,NameAr,Flag,Decimals,AnnualDiscountPercent,IsDefault,SortOrder,IsActive,CreatedAt,IsDeleted)
  VALUES(NEWID(),'EGP','EGP',N'ج.م','Egypt market',N'السوق المصري',N'🇪🇬',0,0,1,0,1,SYSUTCDATETIME(),0);
ELSE UPDATE dbo.PricingCurrencies SET Symbol='EGP',SymbolAr=N'ج.م',NameEn='Egypt market',NameAr=N'السوق المصري',Flag=N'🇪🇬',Decimals=0,AnnualDiscountPercent=0,IsDefault=1,SortOrder=0,IsActive=1,UpdatedAt=SYSUTCDATETIME() WHERE Code='EGP' AND IsDeleted=0;
IF NOT EXISTS(SELECT 1 FROM dbo.PricingCurrencies WHERE Code='USD' AND IsDeleted=0)
  INSERT dbo.PricingCurrencies(Id,Code,Symbol,SymbolAr,NameEn,NameAr,Flag,Decimals,AnnualDiscountPercent,IsDefault,SortOrder,IsActive,CreatedAt,IsDeleted)
  VALUES(NEWID(),'USD','$','$','International market',N'السوق الدولي',N'🌐',2,0,0,1,1,SYSUTCDATETIME(),0);
ELSE UPDATE dbo.PricingCurrencies SET Symbol='$',SymbolAr='$',NameEn='International market',NameAr=N'السوق الدولي',Flag=N'🌐',Decimals=2,AnnualDiscountPercent=0,IsDefault=0,SortOrder=1,IsActive=1,UpdatedAt=SYSUTCDATETIME() WHERE Code='USD' AND IsDeleted=0;

-- Retain prior rows for audit; deactivate them and reuse the dedicated 1..1000000 row when present.
UPDATE dbo.PricingTiers SET IsActive=0, UpdatedAt=SYSUTCDATETIME() WHERE IsDeleted=0 AND IsActive=1 AND CurrencyCode IN ('EGP','USD');
IF NOT EXISTS(SELECT 1 FROM dbo.PricingTiers WHERE CurrencyCode='EGP' AND MinVehicles=1 AND MaxVehicles=1000000 AND IsDeleted=0)
  INSERT dbo.PricingTiers(Id,CurrencyCode,MinVehicles,MaxVehicles,MonthlyPricePerVehicle,ExampleVehicles,IsActive,CreatedAt,IsDeleted)
  VALUES(NEWID(),'EGP',1,1000000,50,10,1,SYSUTCDATETIME(),0);
ELSE UPDATE dbo.PricingTiers SET MonthlyPricePerVehicle=50,ExampleVehicles=10,IsActive=1,UpdatedAt=SYSUTCDATETIME() WHERE Id=(SELECT TOP 1 Id FROM dbo.PricingTiers WHERE CurrencyCode='EGP' AND MinVehicles=1 AND MaxVehicles=1000000 AND IsDeleted=0 ORDER BY CreatedAt, Id);
IF NOT EXISTS(SELECT 1 FROM dbo.PricingTiers WHERE CurrencyCode='USD' AND MinVehicles=1 AND MaxVehicles=1000000 AND IsDeleted=0)
  INSERT dbo.PricingTiers(Id,CurrencyCode,MinVehicles,MaxVehicles,MonthlyPricePerVehicle,ExampleVehicles,IsActive,CreatedAt,IsDeleted)
  VALUES(NEWID(),'USD',1,1000000,4.583,10,1,SYSUTCDATETIME(),0);
ELSE UPDATE dbo.PricingTiers SET MonthlyPricePerVehicle=4.583,ExampleVehicles=10,IsActive=1,UpdatedAt=SYSUTCDATETIME() WHERE Id=(SELECT TOP 1 Id FROM dbo.PricingTiers WHERE CurrencyCode='USD' AND MinVehicles=1 AND MaxVehicles=1000000 AND IsDeleted=0 ORDER BY CreatedAt, Id);

SELECT Code, NameEn, AnnualDiscountPercent, IsDefault, IsActive FROM dbo.PricingCurrencies WHERE IsDeleted=0 ORDER BY Code;
SELECT CurrencyCode, MinVehicles, MaxVehicles, MonthlyPricePerVehicle, IsActive FROM dbo.PricingTiers WHERE IsDeleted=0 ORDER BY CurrencyCode, MinVehicles;
IF N'$(Apply)' = N'1' BEGIN COMMIT TRANSACTION; PRINT 'Applied.'; END
ELSE BEGIN ROLLBACK TRANSACTION; PRINT 'Preview only; rolled back.'; END;
