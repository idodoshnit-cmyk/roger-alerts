#!/usr/bin/env python3
"""Writes ../elad-technician/gallery/jobs.json for the first set of jobs.

Run once after photos.py. Later jobs are added by editing jobs.json (by hand or through the
content editor), so this file is only the record of how the first set was described.
Captions are the client's own words; alt texts describe only what is visible in each photo.
"""
import json, os

HERE = os.path.dirname(os.path.abspath(__file__))
sz = json.load(open(os.path.join(HERE, 'photo-sizes.json')))


def ph(name, alt_he, alt_en, fx=None, fy=None, tag=None, aligned=False):
    d = {"src": f"gallery/{name}.webp", "thumb": f"gallery/{name}-640.webp", "w": sz[name]['w'], "h": sz[name]['h']}
    if tag:
        d["tag"] = tag            # "before" / "after": two neighbours form one before-after frame
    if aligned:
        d["aligned"] = True       # the pair was cropped to the same framing, so one can be wiped over the other
    if fx is not None:
        d["fx"] = fx              # focal point (percent) kept in view when the photo is cropped to the card frame
    if fy is not None:
        d["fy"] = fy
    d["alt_he"] = alt_he
    d["alt_en"] = alt_en
    return d


D = "2026-12-02"   # the day the client sent the photos; jobs with the same date keep the order of this file
jobs = [
    {"id": "fridge-condenser", "date": D, "title_he": "ניקוי מעבה של מקרר, לפני ואחרי", "title_en": "Fridge condenser cleaning, before and after", "device": "fridge", "photos": [
        ph("condenser-before", "מעבה של מקרר מכוסה בשכבת אבק עבה, לפני הניקוי", "Fridge condenser covered in a thick layer of dust, before cleaning", tag="before", aligned=True),
        ph("condenser-after", "אותו מעבה אחרי הניקוי, צלעות המתכת נקיות", "The same condenser after cleaning, with clean metal fins", tag="after", aligned=True)]},
    {"id": "dryer-overhaul", "date": D, "title_he": "שיפוץ מייבש כביסה", "title_en": "Dryer overhaul", "device": "dryer", "photos": [
        ph("dryer-1", "מייבש כביסה פתוח: המנוע חשוף, ועל הרצפה קבל וגלגלת שפורקו לצד כלי עבודה", "Open dryer: the motor is exposed; a capacitor and a pulley that were taken out lie on the floor next to tools", 48, 42),
        ph("dryer-2", "יד בכפפה מחזיקה חלק חדש באריזה מקורית של Electrolux AEG, לצד הגלגלת הישנה", "A gloved hand holds a new part in its original Electrolux AEG bag, next to the old pulley", 50, 55),
        ph("dryer-shaft-before", "ציר במנוע המייבש לפני הניקוי, עם חלודה", "Shaft on the dryer motor before cleaning, rusty", tag="before", aligned=True),
        ph("dryer-shaft-after", "אותו ציר אחרי הניקוי, מתכת נקייה", "The same shaft after cleaning, clean metal", tag="after", aligned=True),
        ph("dryer-5", "מנוע המייבש אחרי ההרכבה, עם גלגלת חדשה ורצועה במקומה", "The dryer motor reassembled, with a new pulley and the belt in place", 50, 32)]},
    {"id": "ac-gas-leak", "date": D, "title_he": "איתור דלף גז במזגן ותיקון", "title_en": "Finding and fixing a gas leak in an air conditioner", "device": "ac", "photos": [
        ph("ac-leak-1", "צינורות נחושת של מזגן, ועיגול ירוק מסמן את מקום הדלף על אחד הצינורות", "Copper pipes of an air conditioner; a green circle marks the leak spot on one pipe", 54, 62),
        ph("ac-leak-2", "תקריב של צינור הנחושת: עיגול סגול מסמן חור קטן בדופן הצינור", "Close-up of the copper pipe: a purple circle marks a small hole in the pipe wall", 54, 55)]},
    {"id": "dryer-heater", "date": D, "title_he": "החלפת גוף חימום במייבש כביסה", "title_en": "Dryer heating element replacement", "device": "dryer", "photos": [
        ph("dryer-heater-1", "גוף חימום שהוצא ממייבש כביסה, מונח ליד חלק חזית של Zanussi", "Heating element removed from a dryer, lying next to a Zanussi front panel part", 48, 39),
        ph("dryer-heater-2", "יד מחזיקה מחבר חשמלי לבן, ליד גוף החימום של מייבש Zanussi", "A hand holds a white electrical connector next to the heating element of a Zanussi dryer", 27, 45)]},
    {"id": "washer-door", "date": D, "title_he": "החלפת דלת למכונת כביסה", "title_en": "Washing machine door replacement", "device": "washer", "photos": [
        ph("washer-door", "מכונת כביסה Bosch בלי דלת, והדלת העגולה מונחת על הרצפה לפניה", "Bosch washing machine without its door; the round door lies on the floor in front of it", 45, 70)]},
    {"id": "washer-miele", "date": D, "title_he": "תיקון מכונת כביסה Miele", "title_en": "Miele washing machine repair", "device": "washer", "photos": [
        ph("washer-miele", "מכונת כביסה Miele עם דלת פתוחה, ולפניה על הרצפה כלי עבודה", "Miele washing machine with its door open; tools lie on the floor in front of it", 50, 40)]},
    {"id": "ac-board", "date": D, "title_he": "החלפת כרטיס אלקטרוני למזגן", "title_en": "Air conditioner control board replacement", "device": "ac", "photos": [
        ph("ac-board", "כרטיס אלקטרוני של מזגן עם מחברים וחוטים צבעוניים", "Air conditioner control board with coloured connectors and wiring", 40, 40)]},
    {"id": "fridge-sharp-test", "date": D, "title_he": "בדיקה ואיתור תקלה במקרר שארפ", "title_en": "Testing and fault-finding on a Sharp fridge", "device": "fridge", "photos": [
        ph("fridge-test", "בדיקת מתח במקרר: יד מצמידה גשש אדום למחבר, ומכשיר המדידה מציג 14.56", "Voltage test on a fridge: a hand holds a red probe on a connector, and the meter reads 14.56", 88, 60)]},
]
out = os.path.join(HERE, '..', 'elad-technician', 'gallery', 'jobs.json')
json.dump({"jobs": jobs}, open(out, 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
print(len(jobs), 'jobs,', sum(len(j['photos']) for j in jobs), 'photos ->', os.path.normpath(out))
