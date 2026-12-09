# Updating existing marketing pricing records

`scripts/update-existing-pricing.sql` changes database pricing data only when explicitly invoked with `Apply=1`. It does not run during startup or migration. Back up the target database, verify the backup and rehearse against an isolated copy before any use. Confirm the database name independently; never copy a test database name into a production command.

From the repository root, supply an authorized SQL Server connection using the method appropriate to that environment, replacing placeholders and keeping credentials out of shell history:

```powershell
sqlcmd -S <server> -d <database> -b -f 65001 -i scripts/update-existing-pricing.sql -v ExpectedDatabase=<database> Apply=0
```

Review both the before and proposed after rows. `Apply=0` rolls the transaction back. Only after confirming the destination and the output, change `Apply=0` to `Apply=1` in the command to commit. Rerunning reuses the same active fixed-price tiers. Prior tiers and other currency rows are retained but deactivated. Restore the verified backup if data recovery is needed.

The existing schema stores a three-decimal monthly equivalent: 50.000 EGP and 4.583 USD. The application rounds the annual price per vehicle before multiplying, yielding 600 EGP or 55 USD per vehicle annually. This is annual billing; the stored monthly figure is not a monthly payment offer. The website caches API pricing for up to five minutes.

Tested locally on `AxpenseLegacyPricingQA` with synthetic 20%-discount tiers and SAR rows: preview rolled back, apply succeeded, and a second apply did not create duplicate active tiers. Production has not been touched.
