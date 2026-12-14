# lab_all_trades_rescored_eod.csv (12-08..12-11)
George 12-14, coordinator OK 12-12 (audit r3_bars / A17). Same lab code as the logged run, but every bar file that ended before 15:50
(ticker left tickers.json mid-day) replaced by Yahoo's full 5m day (fetched 12-12). Originals (lab_all_trades.csv) are UNTOUCHED.
Only rows on early-ending tickers differ; added rows are all live=0. e2e + prep script: project files shadow/e2e_1212/.
Rankings switch to these only after the audit stamp.
