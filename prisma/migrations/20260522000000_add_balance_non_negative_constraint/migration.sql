ALTER TABLE "Account" ADD CONSTRAINT "Account_balance_non_negative" CHECK (balance >= 0);
