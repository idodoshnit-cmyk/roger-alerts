# QuantConnect (LEAN) algorithm: our bots on someone else's simulator and data (user request 12-16).
# MODE "emails": replay Roger's real buy emails (buy 1 min after the email at market, email stop/target, sell 15:55).
# MODE "dipch" : lab bot 44 DIPCH on QuantConnect's own data (gap>=5% vs QC prev close, 09:30 open $1-2,
#                10:25 5m bar closes in the bottom 30% of the 09:30-10:30 range -> buy at 10:30, stop -10%, target +15%,
#                max 2 a day in ticker A-Z order like the lab, sell 15:55).
# Fills are QuantConnect's own models (buy at ask / sell at bid when quote data exists). Fees set to zero here;
# the runner subtracts our 0.2% so the numbers compare 1:1 with sim2.
from AlgorithmImports import *
# Generated 12-16 from trading-bot/data/archive/universe_days.csv and sim2/inputs/live_emails_roger.csv
# DIPCH candidates: our gap>=4%, open 0.9-2.2, avg_vol20>=90k (QuantConnect re-checks gap/price with its own data)
DIP_CANDIDATES = {"2026-09-14": ["AGIG", "ALAR", "KSCP", "LVWR", "NNVC", "OIO", "STKE", "THRY", "TPET", "VAI", "VHUB", "VIP"], "2026-09-15": ["CANG", "CRDF", "GVH", "OSTX", "VIOT"], "2026-09-16": ["AAME", "EJH", "ETS", "IQST", "LUNG", "MSS", "TPST", "TRX", "VENU", "WAFU"], "2026-09-17": ["ABVC", "ACTU", "AGIG", "ANVS", "APVO", "BIVI", "BTBT", "BTCT", "CHGA", "CLLS", "CNTN", "CUPR", "FBLG", "FLYE", "GCTS", "GLDG", "HCAT", "HUIZ", "IBIO", "JELD", "KXIN", "LITS", "MATH", "MWYN", "NAK", "NFGC", "NMTC", "NNVC", "PPBT", "RFL", "SIDU", "SLNH", "SMRT", "TRX", "TURB", "WATR", "WETO", "ZENA", "ZJYL"], "2026-09-18": ["ANPA", "BFRI", "BLNE", "CRMN", "DPU", "FFAI", "GIPR", "LVWR", "NXAT", "STKE", "UPXI", "XRTX", "ZJYL", "ZTG"], "2026-09-21": ["AMOD", "ANPA", "AREC", "AVAT", "BTBT", "BTCS", "BTCT", "DDC", "FFR", "FLYE", "FUFU", "GDC", "GTEC", "HCWB", "LITS", "MI", "MNDR", "NAK", "NCPL", "NNVC", "OIO", "ORBS", "PWCM", "RAYA", "STKE", "SUIG", "TCRT", "TRON", "TUYA", "UPXI", "ZENA"], "2026-09-22": ["BGMS", "FLYE", "GDC", "HYFM", "KSCP", "MYSZ", "QNME", "SPRO", "TOMZ", "TOPS", "VLN"], "2026-09-23": ["DPU", "FLYE", "GRAN", "MNDR", "MSS", "NCPL", "NNVC", "NTRP", "PAAI", "RCON", "RIME", "SMJF", "SQFT", "WAFU"], "2026-09-24": ["CLDI", "DPU", "EPSM", "LITS", "MYSE", "NCPL", "PMAX", "REBN", "SDEV", "SPRU", "TLSA", "WETO", "YJ"], "2026-09-25": ["AIFF", "ALZN", "AVAT", "BENF", "CVKD", "FFR", "GRAN", "IFBD", "LUNG", "MRLN", "NCPL", "NYXH", "OCGN", "OIO", "ORBS", "SDEV", "SUIG", "TVRD", "UPXI"], "2026-09-28": ["CANG", "CUPR", "FFAI", "GYGY", "LXRX", "MGLD", "MWYN", "NYXH", "PMAX", "REBN", "SDEV", "TROO", "TURB", "UXIN", "VIOT", "WBUY", "ZJYL"], "2026-09-29": ["AIFF", "AIXI", "AVAT", "FFAI", "FFR", "INBS", "JAGU", "JELD", "NAUT", "NCPL", "REBN", "RPID", "SDEV", "SRXH", "TURB", "WATR", "YMT"], "2026-09-30": ["AIMD", "AVD", "BTBT", "BTCT", "CNTB", "EPSM", "FFR", "IFBD", "NAK", "NAMM", "NAUT", "NCPL", "NNVC", "NUR", "ORBS", "PWCM", "RIME", "STKE", "SUIG", "TLSA", "UPXI", "WETO"], "2026-10-01": ["AIB", "AISP", "ANPA", "BAK", "BURU", "CMMB", "CTOR", "DPU", "FFAI", "FLNA", "NAMM", "ORKT", "QNC", "QSI", "TROO", "WIT"], "2026-10-02": ["AGIG", "AHG", "AIXI", "ALZN", "BFRI", "BTBT", "BTCT", "DGNX", "FLYE", "LITS", "MATH", "NAMM", "NAUT", "NCT", "NXAT", "ORBS", "ORKT", "POLA", "RDZN", "RETO", "SLBT", "SLNH", "UWMC", "VENU", "VIP"], "2026-10-05": ["BAK", "EJH", "FFAI", "FLX", "GRAN", "GRI", "GVH", "JAGU", "MNOV", "MODD", "NAUT", "NMTC", "QTEX", "RETO", "SER", "SID", "SMJF", "SQFT", "SUIG", "TGE", "VJET"], "2026-10-06": ["ALEC", "CMMB", "EJH", "EVO", "HYFT", "KDK", "LHAI", "NCRA", "OIO", "OLOX", "OSTX", "PWCM", "QTEX", "SID", "SPRO", "TROO", "TURB"], "2026-10-07": ["BIYA", "DPU", "EJH", "LCFY", "MI", "NCPL", "RIME", "SMJF", "SRXH", "TOPP", "VRXA", "WETO", "ZENA"], "2026-10-08": ["AIXI", "GRAN", "KMRK", "NCPL"], "2026-10-09": ["AGIG", "ALZN", "AZIO", "EMAT", "HCWB", "HOVR", "KIDZ", "MATH", "MI", "MKDW", "MSC", "MWC", "MYSZ", "NAMM", "NAUT", "ONEN", "SUIG", "TROO", "WRAP", "XRTX"], "2026-10-12": ["CHGA", "ETS", "LNKS", "NCPL", "PDSB", "RCON", "TDIC", "TURB", "VIOT", "ZYBT"], "2026-10-13": ["BMEA", "CDTG", "CNET", "FCHL", "FLYE", "NCPL", "OPTU", "RENX", "SUGP", "TCRT", "VRXA"], "2026-10-14": ["CBAT", "CRDF", "EVO", "FBLG", "FFAI", "LPCN", "MXCT", "NCPL", "RCON", "REBN", "UZX", "VSA"], "2026-10-15": ["ASPI", "JZ", "MSC", "NAK", "NCPL", "OPK", "TC", "WETO"], "2026-10-16": ["ALEC", "DAIC", "EJH", "FFR", "OPK", "VRXA", "WIT", "XLAB", "ZTG"], "2026-10-19": ["AREC", "AXNX", "BIVI", "BTBT", "CAST", "CXAI", "DCX", "DTCX", "EOSE", "FEMY", "FRGT", "FUFU", "GCTS", "GPRO", "HIVE", "HUIZ", "JYD", "JZ", "KMRK", "KULR", "LAES", "LBGJ", "MNDR", "MRKR", "NWTG", "PLUG"], "2026-10-20": ["ABLV", "ACRV", "CHGA", "CLRO", "CMMB", "HTZ", "JYD", "NCPL", "TVRD", "VRAX", "VRXA", "XCH"], "2026-10-21": ["AHG", "AMOD", "AREC", "ASTI", "AZIO", "CNTN", "DXST", "FFR", "HIVE", "INO", "LGCL", "OLOX", "ONEN", "REBN", "RENX", "VENU"], "2026-10-22": ["AKAN", "AXNX", "BLDP", "CELU", "DXST", "FOFO", "GUTS", "HTCO", "HUHU", "NCPL", "SDEV", "SEV", "STAK", "TENX", "VSA", "XCH"], "2026-10-23": ["AHG", "AKAN", "CYCU", "DXST", "EJH", "GNPX", "LCFY", "STAK", "TVRD"], "2026-10-26": ["ABOS", "ASPI", "BBCI", "BDAI", "CMMB", "CVM", "ESLA", "FTEK", "FUFU", "HTZ", "JZ", "NCT"], "2026-10-27": ["AAME", "BAK", "BBCI", "CHGA", "EOSE", "FRGT", "GCTS", "GRAN", "HTCO", "KDK", "MTNB", "NCT", "NNVC", "POM", "REBN", "STAK", "TDIC"], "2026-10-28": ["AMIX", "BSEM", "CCLD", "CDT", "CLLS", "DCX", "DKI", "KDK", "MBOT", "NXL", "OIO", "POM", "RBBN", "TELA", "ZCMD"], "2026-10-29": ["DKI", "GRAN", "NCPL", "VAI", "VRAX"], "2026-10-30": ["AIAI", "CHR", "JFIN", "NCPL", "REBN", "SCNI", "TPET", "WFF"], "2026-11-02": ["ABAT", "AIAI", "AIFF", "ALLO", "BHR", "BSEM", "DOMH", "DXST", "ELTX", "ENLV", "EVGO", "GCTS", "GENK", "ICG", "ILAG", "INO", "NGEN", "NXH", "ONEN", "STKH", "TGEN", "VENU"], "2026-11-03": ["BIRD", "BIVI", "BSEM", "CHSN", "DAIC", "DRK", "ELTX", "EMAT", "EOSE", "GCTS", "GNSS", "GRAN", "HCWB", "HTCO", "IFBD", "MXCT", "NEOV", "PEW", "PUSA", "STAK", "VAI", "VUZI", "XRTX", "XTND"], "2026-11-04": ["ABAT", "ACIU", "AIFF", "ALEC", "AMTX", "ASTI", "AXG", "BLDP", "BLND", "BYAH", "CABA", "CCLD", "CHR", "CLLS", "CMTG", "CNDT", "CNTN", "CRMN", "DAVI", "DLXY", "EOSE", "EQ", "EVEX", "FBLG", "FLYE", "FTCI", "FTEK", "GAU", "GCTS", "GERN", "GRWG", "HCAT", "HYFT", "IAUX", "IKT", "ILAG", "ITRG", "JELD", "LAC", "LBGJ", "LODE", "MODD", "MYO", "NFGC", "OPEN", "PDSB", "PLG", "PLUG", "RIME", "SLDP", "SLI", "SMRT", "STKE", "TDUP", "THM", "TNON", "UWMC", "WORX", "WRN", "ZNTL"], "2026-11-05": ["AMTX", "BDAI", "CCLD", "CRMN", "EVEX", "JYD", "LODE", "LXRX", "RIME", "SABR", "SCNI", "SEGG", "SKYQ", "VRAX", "VRXA", "ZNB", "ZVIA"], "2026-11-06": ["ADAG", "AIRJ", "AISP", "ALEC", "ASPI", "ASTI", "BBCI", "BIRD", "BTQ", "CDT", "CLNE", "DAVI", "DDD", "DGXX", "EMPD", "ENRD", "EOSE", "FABC", "FISN", "FRMI", "FTEK", "GCTS", "HIVE", "HTCO", "INDI", "KDK", "KEEL", "LAES", "MODD", "MVIS", "MX", "MYND", "NEXR", "NKLR", "NUAI", "PCSA", "PLBY", "PLUG", "RZLV", "SLDP", "STAK", "VLN", "WFF", "XLAB", "XTND"], "2026-11-09": ["ADAG", "ADCT", "ALLO", "AUTL", "AXNX", "BIVI", "BXBL", "CABA", "DWTX", "FEMY", "FHTX", "HCAT", "HURA", "IHRT", "INO", "LXRX", "MWC", "NCPL", "PCT", "PLUG", "RDGT", "SMRT", "WORX", "XTND", "XXII"], "2026-11-10": ["CISS", "CVM", "DOUG", "DWTX", "KLTR", "KULR", "MEDS", "MWC", "MXCT", "SCNI", "TNON", "TTEC", "WFF", "XLAB", "ZNTL"], "2026-11-11": ["ADAG", "AIAI", "AIXI", "ASPI", "BBCI", "BDAI", "BDTX", "BIRD", "BRAI", "BXBL", "CANG", "DDC", "DDD", "DTI", "EDSA", "EMAT", "EOSE", "FEAM", "FMFC", "FRMI", "GCTS", "GEVO", "HIVE", "HOLO", "HURA", "IFRX", "IPW", "KDK", "KEEL", "LAES", "MASK", "MNTK", "MODD", "NKTX", "OCGN", "QSI", "SNWV", "SSM", "TDIC", "TE", "TGEN", "TROO", "VSA", "WORX", "XXII"], "2026-11-12": ["CRMN", "ENGN", "FMFC", "HMR", "ICMB", "JYD", "PRQR", "QTEX"], "2026-11-13": ["AAME", "AIXI", "BBCI", "BIRD", "BOF", "CDXS", "CNVS", "EHGO", "EMPD", "ENLV", "EOSE", "FEMY", "HURA", "ICMB", "LFMD", "MRLN", "MTVA", "OBAI", "OIO", "SLSN", "SRTM", "STAK", "ZVIA"], "2026-11-16": ["AIAI", "AIMD", "AKAN", "BSEM", "CANG", "ELAB", "FISN", "GNLX", "GP", "HOST", "KLTR", "MNTK", "NCMI", "NCPL", "PCT", "QTEX", "TROO", "UPC", "XOS", "YMT"], "2026-11-17": ["ACXP", "BOF", "BXBL", "CANG", "CVM", "CYPH", "DAVI", "FLYE", "GLAS", "HOST", "IFBD", "IPW", "NKLR", "PCT", "PYXS", "REED", "REI", "RYDE", "RZLV", "SAGT", "SRTM", "STKH", "TAOX", "TNON", "TSQ"], "2026-11-18": ["ACXP", "BBCI", "DAVI", "DDL", "EDSA", "EOSE", "FEAM", "GANX", "GMM", "HIHO", "HOLO", "HOST", "HTCO", "ICG", "IFBD", "IPW", "KULR", "LAES", "MKDW", "NKLR", "OBAI", "OPEN", "QSI", "SPRC", "SSII", "WKHS", "ZKH", "ZSQR"], "2026-11-19": ["ARAI", "ASPI", "ASTI", "BTQ", "BYAH", "CVM", "CYPH", "DAVI", "DDD", "DH", "GAME", "GEVO", "GMM", "GOVX", "GRO", "HIHO", "IPWR", "KDK", "KEEL", "LAES", "LGHL", "MRKR", "NKLR", "NNVC", "OBAI", "PCT", "QNC", "RAIN", "RZLV", "SHMD", "SPRC", "STIM"], "2026-11-20": ["ACXP", "BBCI", "BYAH", "CBUS", "CRVO", "CVM", "EHGO", "FBIO", "IMDX", "MOBX", "OBAI", "OGEN", "PASW", "SAGT", "SRTM", "STAK", "SVRE", "TROO"], "2026-11-23": ["ABR", "ACIU", "ACXP", "AIOT", "AIRJ", "AISP", "AIXI", "ALT", "AMCI", "AMPG", "ASPI", "ATER", "ATLX", "BBAI", "BBCI", "BBOT", "BDTX", "BIRD", "BLDP", "BRAI", "BRNX", "BTQ", "BWEN", "CABA", "CCLD", "CERS", "CGEN", "CNTN", "CNVS", "CNXU", "CRVO", "CVM", "CYCU", "CYPH", "DDD", "DFNS", "DGXX", "DNN", "DPRO", "DRK", "DWTX", "EDIT", "ELAB", "ELDN", "ELOG", "ELTX", "EMPD", "ENGN", "ENLV", "ENVX", "EOSE", "EVEX", "EVGO", "EXFY", "FABC", "FBIO", "FEAM", "FEMY", "FHTX", "FRMM", "GAU", "GCTS", "GDC", "GEMI", "GEVO", "GRO", "HIHO", "HIVE", "HOST", "HOVR", "HSDT", "HTZ", "HUBC", "HURA", "HYLN", "IAUX", "IDN", "IFRX", "IKT", "IMDX", "INDI", "INO", "IPSC", "IPWR", "ITRG", "JFIN", "KEEL", "KLTR", "KULR", "LAC", "LAES", "LBGJ", "LFMD", "LODE", "LPCN", "MEDS", "MNTK", "MOB", "MOBX", "MPT", "MSS", "MWC", "MWYN", "MXCT", "NAGE", "NERV", "NFGC", "NGEN", "NKLR", "NNDM", "NSTR", "NXDR", "OGG", "OPAL", "OPEN", "ORIO", "PACB", "PCT", "PLUG", "PODC", "PROK", "QMLS", "QSI", "QTEX", "RBBN", "RCAT", "RCKT", "RCT", "RENT", "RZAI", "SABR", "SANA", "SEER", "SHMD", "SLDP", "SLI", "SNDL", "SNT", "SPCE", "STAK", "STIM", "STKE", "SY", "TAOX", "TDUP", "TE", "TENX", "TGEN", "THM", "TII", "TLRY", "TMC", "TMQ", "TOPS", "TREO", "TROX", "TSQ", "UP", "UWMC", "VBIO", "VESI", "VFF", "VIVO", "VLN", "VRRM", "VUZI", "WKHS", "WOK", "WORX", "WRAP", "WRN", "XLAB", "XNDU", "XTND", "YMT", "YSG", "ZSQR"], "2026-11-24": ["APUS", "BBCI", "BXBL", "DPRO", "ELOG", "HOST", "HYLN", "IPST", "JYD", "JZ", "MEDS", "MSS", "PMVP", "RZAI", "SSII", "TMCR", "TSQ", "VANI"], "2026-11-25": ["ACXP", "AIMD", "BHR", "CYAB", "DKI", "GLXG", "GP", "HIHO", "KDK", "LVWR", "MEDS", "MWYN", "OIO", "SHMD", "SSII", "SVRE", "WHLR"], "2026-11-27": ["AARD", "ACXP", "ADAG", "ADGM", "AIXI", "ARAI", "ASPI", "BENF", "BLDP", "BRAI", "BTQ", "BXBL", "BYAH", "CIG", "CSTE", "CTNT", "CVKD", "CXAI", "CYAB", "CYPH", "DDD", "DFNS", "DGXX", "DNN", "DOUG", "ENVX", "EOSE", "EVEX", "FEAM", "FLYE", "GAU", "GCTS", "GP", "HCAT", "HMR", "HTZ", "HUYA", "IAUX", "INDI", "IPW", "IPWR", "ITRG", "KDK", "KEEL", "KYNB", "LAES", "LODE", "MCRB", "MEDS", "MINE", "MKDW", "MNTS", "MOBX", "MWC", "NAUT", "NBP", "NEOV", "NFGC", "NKLR", "NRSN", "OFAL", "OGG", "OPEN", "ORIO", "PCT", "PLBY", "QMLS", "QNC", "RCAT", "RCT", "SHMD", "SLDP", "SLI", "SMX", "SNT", "SPCE", "SPRC", "SPRU", "TAOX", "TBLA", "TE", "TGEN", "THM", "TMC", "TMQ", "TSQ", "UPC", "USAS", "VIVO", "VUZI", "WHLR", "WORX", "WRAP", "WRN", "XLAB"], "2026-11-30": ["AIRJ", "BGLC", "BRAI", "BTQ", "CIIT", "DAVA", "ELAB", "HIHO", "HUBC", "IBIO", "LAES", "LBGJ", "LICN", "MAIA", "MKDW", "MNDR", "MOB", "MSS", "QNTM", "QTRX", "RZAI", "SEER", "SHMD", "SKYE", "SNWV", "SSII", "TSQ", "VENU", "VESI", "VNET", "WFF", "XCUR", "XRTX"], "2026-12-01": ["AISP", "AMCI", "AMTX", "BLDP", "BRAI", "BYAH", "CNTN", "CYPH", "ENVX", "FLYE", "GEMI", "GLAS", "GNPX", "HIVE", "HTCO", "IMDX", "IPSC", "IPW", "KEEL", "LGHL", "LICN", "MEDS", "MRKR", "NKLR", "PALI", "PLUG", "QNC", "SHMD", "SNWV", "SSII", "TGEN", "TWG", "XCUR", "XOS", "ZJK"], "2026-12-02": ["ANPA", "BBOT", "BDAI", "BDRX", "BSIN", "BYAH", "CIIT", "DKI", "HMR", "LBGJ", "MTVA", "NSTR", "OFAL", "PEW", "SWRD", "TDIC", "TGHL", "TSQ", "WFF"], "2026-12-03": ["ANVS", "CIIT", "FCHL", "FEMY", "FGL", "INLF", "JYD", "LICN", "NSTR", "NWTG", "POAS", "POM", "PUSA", "QNC", "QTEX", "QUCY", "SLSN", "THM", "TROO", "VSA"], "2026-12-04": ["ANVS", "DFNS", "DPU", "ELPW", "EVRL", "FEMY", "GAME", "KLC", "LGCL", "LVWR", "MOB", "OCGN"], "2026-12-07": ["BCHT", "CYCU", "DAVA", "ELAB", "EXYN", "ICCM", "JEM", "LICN", "LVWR", "MSS", "NSTR", "NTRP", "OXBR", "PLBY", "PRFX", "PUSA", "RDGT", "SNAL", "TSQ", "VUZI", "WFF"], "2026-12-08": ["ARAI", "BCG", "BGDE", "BIAF", "CANG", "CBUS", "CHGA", "EVRL", "GP", "HXHX", "HYPD", "INVZ", "KLTR", "NNVC", "NTHI", "NWTG", "OIO", "ONCO", "RCON", "SCNI", "SNT", "STEM", "SY", "XCUR", "YMT"], "2026-12-09": ["BKKT", "CAN", "CANG", "DFDV", "ELAB", "GNLX", "HIVE", "HYPD", "IFRX", "INHD", "LBGJ", "MOBX", "NSTR", "QNTM", "SCAG", "SCNI", "SNOA", "STAK", "TSQ", "VERU", "VGAS", "XLAB"]}
# Roger live emails: issue, date, email time ET HH:MM, ticker, email price, stop, target
EMAILS = [[3, "2026-10-26", "09:50", "CLRO", 5.23, 4.02, 5.49], [4, "2026-10-26", "10:00", "RENT", 2.98, 2.63, 3.13], [5, "2026-10-26", "10:00", "BRAI", 4.72, 4.19, 4.95], [12, "2026-10-26", "10:15", "FRMM", 3.4, 3.21, 3.56], [14, "2026-10-26", "11:00", "AZTR", 1.26, 1.22, 1.32], [26, "2026-10-28", "09:40", "SSP", 2.46, 2.3, 2.58], [28, "2026-10-28", "09:50", "ELVA", 5.61, 5.4, 5.89], [29, "2026-10-28", "09:50", "EVMN", 5.74, 5.22, 6.03], [41, "2026-11-02", "09:40", "GITS", 1.82, 1.76, 2.09], [42, "2026-11-02", "09:40", "XPOF", 4.8, 4.58, 5.52], [44, "2026-11-02", "13:15", "KPRX", 1.84, 1.75, 2.12], [50, "2026-11-03", "09:50", "CVGI", 3.8, 3.46, 4.37], [51, "2026-11-03", "09:50", "DAIC", 1.14, 1.07, 1.31], [52, "2026-11-03", "12:25", "CHSN", 1.19, 1.11, 1.37], [58, "2026-11-04", "09:40", "OPRT", 12.6, 11.78, 14.49], [59, "2026-11-04", "09:40", "DFH", 11.77, 10.9, 13.54], [60, "2026-11-04", "09:45", "ANGI", 7.3, 6.37, 8.39], [66, "2026-11-05", "09:40", "ZVIA", 1.39, 1.36, 1.6], [67, "2026-11-05", "09:40", "ARDT", 15.41, 14.21, 17.72], [68, "2026-11-05", "09:50", "PLTK", 2.5, 2.3, 2.88], [74, "2026-11-06", "10:05", "STAK", 2.1, 1.83, 2.42], [76, "2026-11-06", "12:35", "SNT", 1.92, 1.77, 2.21], [80, "2026-11-09", "09:45", "QXO", 13.11, 12.65, 15.07], [81, "2026-11-09", "09:45", "GTN", 5.38, 5.13, 6.19], [82, "2026-11-09", "09:45", "ULCC", 8.16, 7.83, 9.38], [88, "2026-11-10", "09:40", "RAIL", 4.81, 4.6, 5.53], [92, "2026-11-11", "10:00", "BW", 5.19, 4.8, 5.97], [93, "2026-11-11", "10:00", "FSLY", 17.61, 17.0, 20.25], [94, "2026-11-11", "10:00", "SB", 8.02, 7.84, 9.22], [101, "2026-11-12", "09:50", "GSM", 3.1, 2.79, 3.56], [102, "2026-11-12", "10:45", "MSC", 1.02, 0.918, 1.17], [108, "2026-11-13", "11:10", "FCUV", 5.85, 5.26, 6.73], [111, "2026-11-13", "12:35", "STRO", 10.26, 9.23, 11.8], [118, "2026-11-16", "09:50", "GRDX", 4.09, 3.68, 4.7], [119, "2026-11-16", "10:05", "HIHO", 1.12, 1.01, 1.29], [128, "2026-11-17", "09:45", "NCT", 8.75, 7.87, 10.06], [129, "2026-11-17", "09:45", "TSQ", 1.38, 1.24, 1.59], [131, "2026-11-17", "09:50", "VAI", 2.43, 2.19, 2.8], [130, "2026-11-17", "09:50", "KURA", 7.66, 6.89, 8.8], [132, "2026-11-17", "09:50", "IPW", 1.29, 1.16, 1.48], [133, "2026-11-17", "09:55", "SCZM", 7.52, 6.77, 8.65], [140, "2026-11-17", "13:40", "TCX", 15.35, 13.81, 17.65], [154, "2026-11-19", "09:50", "MAGN", 12.64, 11.38, 14.54], [162, "2026-11-23", "09:45", "FRVO", 11.19, 10.07, 12.87], [163, "2026-11-23", "09:45", "ADTN", 4.43, 3.99, 5.09], [164, "2026-11-23", "09:45", "ZH", 2.27, 2.04, 2.61], [165, "2026-11-23", "09:45", "QDEL", 8.94, 8.05, 10.28], [166, "2026-11-23", "09:45", "KURA", 7.38, 6.64, 8.49], [167, "2026-11-23", "09:50", "XLAB", 1.64, 1.48, 1.88], [168, "2026-11-23", "09:50", "QMCO", 13.23, 11.91, 15.21], [169, "2026-11-23", "09:50", "BTGO", 3.75, 3.38, 4.31], [170, "2026-11-23", "09:50", "RELL", 16.57, 14.91, 19.05], [172, "2026-11-23", "09:50", "CMPS", 8.7, 7.83, 10.0], [171, "2026-11-23", "09:50", "CABA", 1.02, 0.918, 1.17], [173, "2026-11-23", "09:50", "NVAX", 7.98, 7.18, 9.18], [174, "2026-11-23", "09:50", "MLYS", 14.43, 12.99, 16.59], [175, "2026-11-23", "09:50", "PGEN", 4.52, 4.07, 5.2], [176, "2026-11-23", "09:50", "TIGR", 3.9, 3.51, 4.49], [177, "2026-11-23", "09:55", "KNOP", 9.04, 8.14, 10.4], [178, "2026-11-23", "09:55", "NUAI", 4.41, 3.97, 5.07], [179, "2026-11-23", "09:55", "OMH", 4.11, 3.7, 4.73], [180, "2026-11-23", "10:00", "YSS", 3.87, 3.48, 4.45], [181, "2026-11-23", "10:00", "SECZ", 7.08, 6.37, 8.14], [182, "2026-11-23", "10:00", "SA", 18.43, 16.59, 21.2], [183, "2026-11-23", "10:05", "ADUR", 8.44, 7.6, 9.71], [184, "2026-11-23", "10:05", "MRAM", 10.59, 9.53, 12.18], [185, "2026-11-23", "10:05", "SERV", 2.34, 2.11, 2.69], [186, "2026-11-23", "10:05", "HIMX", 7.92, 7.13, 9.11], [187, "2026-11-23", "10:05", "SRPT", 14.31, 12.88, 16.46], [188, "2026-11-23", "10:15", "BTX", 7.37, 6.63, 8.47], [189, "2026-11-23", "10:15", "CCOI", 3.39, 3.05, 3.9], [190, "2026-11-23", "10:20", "ULCC", 8.29, 7.46, 9.53], [191, "2026-11-23", "10:20", "REAL", 11.65, 10.49, 13.4], [192, "2026-11-23", "10:20", "AI", 10.02, 9.01, 11.52], [193, "2026-11-23", "10:20", "HSAI", 12.87, 11.58, 14.8], [194, "2026-11-23", "10:20", "OM", 2.98, 2.68, 3.42], [195, "2026-11-23", "10:25", "ALMS", 4.32, 3.89, 4.97], [196, "2026-11-23", "10:25", "ADEA", 14.08, 12.67, 16.19], [197, "2026-11-23", "10:25", "NTGR", 18.6, 16.74, 21.39], [198, "2026-11-23", "10:30", "NVTS", 7.69, 6.92, 8.84], [200, "2026-11-23", "10:40", "FOSL", 7.85, 7.06, 9.03], [202, "2026-11-23", "11:00", "ETOR", 19.64, 17.68, 22.59], [203, "2026-11-23", "11:15", "CMCO", 19.1, 17.19, 21.96], [204, "2026-11-23", "11:20", "AVEX", 11.73, 10.56, 13.49], [205, "2026-11-23", "11:20", "CRSR", 12.01, 10.81, 13.81], [206, "2026-11-23", "11:25", "CDNL", 5.39, 4.85, 6.2], [207, "2026-11-23", "11:55", "IA", 18.56, 16.7, 21.34], [208, "2026-11-23", "11:55", "HAPN", 14.6, 13.14, 16.79], [210, "2026-11-23", "12:25", "GRRR", 6.33, 5.7, 7.28], [211, "2026-11-23", "13:00", "AIP", 19.07, 17.16, 21.93], [213, "2026-11-23", "14:10", "BLZE", 7.54, 6.79, 8.67], [214, "2026-11-23", "14:30", "PRE", 9.88, 8.89, 11.36], [216, "2026-11-23", "15:10", "IPX", 10.92, 9.83, 12.56], [269, "2026-11-24", "09:50", "PMVP", 1.03, 0.927, 1.18], [283, "2026-11-27", "09:45", "AVEX", 13.93, 12.54, 16.72], [284, "2026-11-27", "09:45", "HUYA", 1.97, 1.77, 2.36], [285, "2026-11-27", "09:50", "PPTA", 16.36, 14.72, 19.63], [286, "2026-11-27", "09:55", "SPRC", 1.21, 1.09, 1.45], [287, "2026-11-27", "09:55", "HYMC", 14.91, 13.42, 17.9], [288, "2026-11-27", "09:55", "ARQQ", 12.14, 10.93, 14.57], [289, "2026-11-27", "09:55", "TGB", 5.97, 5.37, 7.16], [290, "2026-11-27", "10:00", "IQMX", 7.7, 6.93, 9.24], [291, "2026-11-27", "10:05", "AGBK", 6.37, 5.73, 7.64], [292, "2026-11-27", "10:15", "PAX", 10.11, 9.09, 12.13], [293, "2026-11-27", "10:15", "EMPD", 2.33, 2.1, 2.8], [294, "2026-11-27", "10:15", "ZH", 2.77, 2.49, 3.32], [295, "2026-11-27", "10:20", "SATL", 2.7, 2.43, 3.24], [296, "2026-11-27", "10:20", "BKSY", 17.44, 15.7, 20.93], [297, "2026-11-27", "10:25", "VOYG", 19.78, 17.8, 23.74], [298, "2026-11-27", "10:30", "AFYA", 12.05, 10.85, 14.47], [300, "2026-11-27", "10:40", "OPTX", 7.68, 6.91, 9.22], [301, "2026-11-27", "10:40", "SKIL", 1.89, 1.7, 2.27], [302, "2026-11-27", "10:45", "HIMX", 7.89, 7.11, 9.47], [303, "2026-11-27", "11:30", "GUNN", 6.29, 5.67, 7.55], [304, "2026-11-27", "11:35", "LONA", 2.88, 2.6, 3.46], [305, "2026-11-27", "11:35", "CPIX", 8.55, 7.7, 10.26], [308, "2026-11-27", "11:50", "CRESY", 8.72, 7.85, 10.46], [309, "2026-11-27", "11:50", "CNL", 10.26, 9.23, 12.31], [335, "2026-11-30", "09:50", "AGLT", 7.71, 6.94, 9.26], [337, "2026-11-30", "10:55", "APMD", 14.98, 13.49, 17.98], [344, "2026-12-01", "10:00", "WYFI", 8.24, 7.42, 9.89], [345, "2026-12-01", "10:00", "NEO", 17.38, 15.64, 20.85], [346, "2026-12-01", "10:05", "CUE", 9.53, 8.57, 11.43], [349, "2026-12-01", "10:35", "DFDV", 2.64, 2.38, 3.17], [358, "2026-12-02", "09:50", "OOMA", 20.82, 18.74, 24.99], [359, "2026-12-02", "10:00", "EVO", 1.6, 1.44, 1.93], [360, "2026-12-02", "10:05", "UMAC", 12.3, 11.07, 14.76], [370, "2026-12-03", "09:50", "RSI", 12.64, 11.38, 15.17], [371, "2026-12-03", "09:50", "SGHC", 11.49, 10.34, 13.79], [386, "2026-12-07", "09:50", "AVZO", 7.39, 6.65, 8.87], [387, "2026-12-07", "09:50", "EMPD", 2.25, 2.02, 2.7], [388, "2026-12-07", "09:50", "BHFAM", 10.1, 9.09, 12.12], [394, "2026-12-07", "12:25", "EVMN", 9.0, 8.1, 10.8], [401, "2026-12-08", "10:15", "DBI", 4.97, 4.47, 5.96], [415, "2026-12-09", "10:00", "HYPD", 2.04, 1.84, 2.45], [416, "2026-12-09", "10:10", "NVA", 3.13, 2.82, 3.76], [419, "2026-12-09", "10:25", "INNV", 10.02, 9.02, 12.02]]

MODE = "emails"
TRADE_USD = 5000.0


class ZeroFee(FeeModel):
    def get_order_fee(self, parameters):
        return OrderFee(CashAmount(0, "USD"))


class RogerOnQC(QCAlgorithm):
    def initialize(self):
        days = sorted(DIP_CANDIDATES) if MODE == "dipch" else sorted({e[1] for e in EMAILS})
        y, m, d = map(int, days[0].split("-")); self.set_start_date(y, m, d)
        y, m, d = map(int, days[-1].split("-")); self.set_end_date(y, m, d)
        self.set_cash(1_000_000)
        self.set_security_initializer(self._init_security)
        self.spy = self.add_equity("SPY", Resolution.MINUTE).symbol
        self.emails_by_day = {}
        for e in EMAILS:
            self.emails_by_day.setdefault(e[1], []).append(e)
        self.today = None
        self.subs = {}          # ticker -> symbol
        self.plans = []         # dicts: ticker, at (minute of day), stop, target or pct, tag
        self.open_pos = {}      # symbol -> dict(stop_ticket, target_ticket, tag)
        self.bars = {}          # ticker -> list of 1m bars (time, o, h, l, c, v)
        self.prev_close = {}
        self.dip_done = False
        self.trades = []
        self.schedule.on(self.date_rules.every_day(self.spy), self.time_rules.at(9, 0), self.start_day)
        self.schedule.on(self.date_rules.every_day(self.spy), self.time_rules.at(15, 55), self.close_all)
        self.schedule.on(self.date_rules.every_day(self.spy), self.time_rules.at(16, 5), self.end_day)

    def _init_security(self, sec):
        sec.set_fee_model(ZeroFee())
        sec.set_data_normalization_mode(DataNormalizationMode.RAW)

    def start_day(self):
        day = self.time.strftime("%Y-%m-%d")
        self.today, self.plans, self.bars, self.prev_close, self.dip_done = day, [], {}, {}, False
        if MODE == "emails":
            tickers = sorted({e[3] for e in self.emails_by_day.get(day, [])})
        else:
            tickers = DIP_CANDIDATES.get(day, [])
        for t in tickers:
            try:
                sym = self.add_equity(t, Resolution.MINUTE, extended_market_hours=False).symbol
            except Exception as ex:
                self.log(f"NOSUB|{day}|{t}|{ex}"); continue
            self.subs[t] = sym
            h = self.history(sym, 3, Resolution.DAILY)
            pc = None
            if h is not None and not h.empty:
                closes = [float(x) for x in h["close"].values]
                pc = closes[-1] if closes else None
            self.prev_close[t] = pc
            self.bars[t] = []
        if MODE == "emails":
            for (issue, _d, hhmm, t, price, stop, tp) in self.emails_by_day.get(day, []):
                hh, mm = map(int, hhmm.split(":"))
                self.plans.append({"ticker": t, "at": hh * 60 + mm + 1, "stop": stop, "target": tp,
                                   "tag": f"EMAIL|{issue}|{day}|{t}|{price}"})

    def on_data(self, data):
        if self.today is None:
            return
        now = self.time.hour * 60 + self.time.minute
        for t, sym in self.subs.items():
            if data.bars.contains_key(sym):
                b = data.bars[sym]
                bt = b.time.hour * 60 + b.time.minute   # bar START minute
                self.bars[t].append((bt, float(b.open), float(b.high), float(b.low), float(b.close), float(b.volume)))
        if MODE == "dipch" and not self.dip_done and now >= 630:
            self.dip_done = True
            self.dipch_signals()
        for p in list(self.plans):
            if now >= p["at"]:
                self.plans.remove(p)
                self.enter(p)

    def dipch_signals(self):
        picks = []
        for t in sorted(self.bars):
            bs = [x for x in self.bars[t] if 570 <= x[0] < 630]
            if not bs or bs[0][0] != 570:
                continue
            o0 = bs[0][1]; pc = self.prev_close.get(t)
            if not pc or pc <= 0:
                self.log(f"NOPC|{self.today}|{t}"); continue
            gap = o0 / pc - 1
            if not (gap >= 0.05 and 1 <= o0 <= 20 and o0 < 2):
                continue
            hi = max(x[2] for x in bs); lo = min(x[3] for x in bs)
            last = [x for x in bs if x[0] >= 625]
            if not last or hi <= lo:
                continue
            c625 = last[-1][4]
            pos = (c625 - lo) / (hi - lo)
            self.log(f"DIPCAND|{self.today}|{t}|gap={gap:.4f}|open={o0}|pos={pos:.3f}")
            if pos <= 0.30:
                picks.append(t)
        for t in picks[:2]:
            self.enter({"ticker": t, "pct": True, "tag": f"DIPCH|{self.today}|{t}"})

    def enter(self, p):
        sym = self.subs.get(p["ticker"])
        if sym is None:
            self.log(f"NOFILL_NOSUB|{p['tag']}"); return
        sec = self.securities[sym]
        price = sec.ask_price if sec.ask_price > 0 else sec.price
        if price <= 0:
            self.log(f"NOFILL_NOPRICE|{p['tag']}"); return
        if p.get("pct"):
            stop, target = price * 0.90, price * 1.15
        else:
            stop, target = p["stop"], p["target"]
            if price <= stop or price >= target:
                self.log(f"NOFILL_PAST_LEVEL|{p['tag']}|{price}"); return
        qty = int(TRADE_USD / price)
        if qty <= 0:
            return
        tk = self.market_order(sym, qty, tag=f"BUY|{p['tag']}")
        self.open_pos[sym] = {"qty": qty, "stop": stop, "target": target, "tag": p["tag"], "st": None, "tg": None,
                              "entry": tk}

    def on_order_event(self, ev):
        if ev.status != OrderStatus.FILLED:
            return
        sym = ev.symbol
        pos = self.open_pos.get(sym)
        if pos is None:
            return
        tag = pos["tag"]
        if ev.direction == OrderDirection.BUY:
            pos["entry_px"] = float(ev.fill_price)
            q = pos["qty"]
            pos["st"] = self.stop_market_order(sym, -q, round(pos["stop"], 4), tag=f"STOP|{tag}")
            pos["tg"] = self.limit_order(sym, -q, round(pos["target"], 4), tag=f"TARGET|{tag}")
        else:
            kind = "stop" if (pos.get("st") is not None and ev.order_id == pos["st"].order_id) else "target"
            self.record(pos, float(ev.fill_price), kind)
            for k in ("st", "tg"):
                t = pos.get(k)
                if t is not None and t.order_id != ev.order_id and t.status not in (OrderStatus.FILLED, OrderStatus.CANCELED):
                    t.cancel()
            self.open_pos.pop(sym, None)

    def close_all(self):
        for sym, pos in list(self.open_pos.items()):
            for k in ("st", "tg"):
                t = pos.get(k)
                if t is not None and t.status not in (OrderStatus.FILLED, OrderStatus.CANCELED):
                    t.cancel()
            q = self.portfolio[sym].quantity
            if q > 0:
                px = self.securities[sym].bid_price or self.securities[sym].price
                self.market_order(sym, -q, tag=f"CLOSE|{pos['tag']}")
                self.record(pos, float(px), "close")
            self.open_pos.pop(sym, None)

    def record(self, pos, exit_px, kind):
        e = pos.get("entry_px")
        if not e:
            return
        pct = (exit_px / e - 1) * 100 - 0.2      # our 0.2% fee, same as sim2 "light flat"
        self.trades.append((pos["tag"], e, exit_px, kind, pct))

    def on_end_of_algorithm(self):
        t = self.trades
        n = len(t); w = sum(1 for x in t if x[4] > 0)
        avg = sum(x[4] for x in t) / n if n else 0.0
        money = 100.0
        for x in t:
            money *= 1 + 0.5 * x[4] / 100       # $100, 50% per trade, like our reports
        self.set_runtime_statistic("Trades", str(n))
        self.set_runtime_statistic("Win %", f"{100 * w / n:.0f}" if n else "-")
        self.set_runtime_statistic("Avg % net", f"{avg:+.2f}")
        self.set_runtime_statistic("$100 ->", f"{money:.0f}")
        self.log(f"SUMMARY|{MODE}|n={n}|win={w}|avg={avg:+.3f}|money={money:.1f}")
        for x in t:
            self.log(f"T|{x[0]}|{x[1]:.4f}|{x[2]:.4f}|{x[3]}|{x[4]:+.2f}")

    def end_day(self):
        for t, sym in list(self.subs.items()):
            if self.portfolio[sym].quantity == 0:
                self.remove_security(sym)
                self.subs.pop(t, None)
        self.today = None
