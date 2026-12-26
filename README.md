# Типик на Българската православна църква

The Typikon (church rule) of the Bulgarian Orthodox Church as Markdown text, made from a scan so that it can be searched, quoted and checked against the [church calendar](https://github.com/cherkva/calendar). It is published at https://cherkva.org/typikon/.

Source: *Типик или църковен устав*, second edition, Synodal Publishing House, Sofia 1980. The Holy Synod approved the text on 18 March 1977.

## Contents

| File | Content | Pages |
| --- | --- | --- |
| [00-predgovor.md](00-predgovor.md) | Title pages and preface | 1–9 |
| [01-obshti-ukazaniya.md](01-obshti-ukazaniya.md) | Part 1: general instructions | 11–63 |
| [02-minei/](02-minei/) | Part 2: fixed feasts, one file for each month from September to August | 65–411 |
| [03-triod/1-posten-triod.md](03-triod/1-posten-triod.md) | Part 3: Lenten Triodion | 413–453 |
| [03-triod/2-cveten-triod.md](03-triod/2-cveten-triod.md) | Part 3: Pentecostarion | 454–482 |
| [04-prilozheniya.md](04-prilozheniya.md) | Appendices: Sundays before the Triodion, kathismata, tones, Pascha tables, **fasts (pp. 511–512)**, abbreviations | 483–512 |
| [05-sadarzhanie.md](05-sadarzhanie.md) | Table of contents | 513–521 |

## How to read the files

- `⟦N⟧` marks the point where page N of the printed book begins. Pages 10, 64, 412 and 498 are not in the scan.
- Bold and italic follow the print. Italic is mostly Church Slavonic. Words that the book prints with wide letter spacing are in bold.
- Footnotes with a number (`[^1]`) are the book's own.
- Footnotes named `ред` (`[^ред-1]`) are notes made for this edition. Most of them mark misprints: the text keeps what is printed, and the note says what was probably meant.
- Spelling follows the print, including forms that vary from page to page.
- Notes and corrections that someone wrote by hand in the scanned copy are left out.
- A line such as `<!-- /may/21/ … -->` or `<!-- #3-liturgy -->` gives the text after it its address. See below.

## Addresses

Quote a rule by its day, case and service, not by its page:

| What | Cited as | Address under `https://cherkva.org/typikon` |
| --- | --- | --- |
| A fixed day | Типик, 21 май, т. 3, литургия | `/may/21/#3-liturgy` |
| A movable day | Типик, Неделя на слепия, утреня | `/pentecostarion/blind-man/#matins` |
| An appendix | Типик, Приложение 4 | `/appendix/4/` |
| Any paragraph | Типик, 21 май, § 7 | `/may/21/#p7` |
| A printed page | Типик, с. 151 | `/page/151/` |

The full list is at https://cherkva.org/typikon/addresses.txt. The book's references to itself are links to these addresses, and the printed words stay as they are. References to other books (the Menaion, the Horologion and so on) are plain text.

Addresses are permanent. They are written in the text by hand and do not follow the headings, so a corrected heading breaks nothing. Paragraph numbers are counted on each page, and `npm test` compares them with [addresses.tsv](addresses.tsv):

- To add a paragraph after § 7, put `<!-- #p7a -->` on the line before it. The numbers after it stay.
- To join § 7 and § 8, put `<!-- #p7 #p8 -->` before the joined paragraph.
- After adding an address, run `npm run lock`. It refuses to drop or move a published one.

## The site

```
npm ci
npm test         # every link opens a real place, no address is lost
npm run build    # writes _site/
```

The scripts are in [site/](site/). The pages load nothing from other sites. The front page and the pages of days load one file that is not in this repository: `/calendar/bg-orthodox-calendar.js`, which [cherkva/calendar](https://github.com/cherkva/calendar) publishes at the same address, cherkva.org. From it `site/script.js` takes the rule for today, the next date of each page and the folk names for the search. Where the file is missing, only the dates are missing. Everyday names that the calendar does not use, such as Коледа, are in `ALSO` in [site/names.js](site/names.js).

The opening of a case, which the book prints in bold inside its paragraph, is marked as a heading on the page. Its words and its place stay as printed.
 The fonts in [site/fonts/](site/fonts/) are [Sofia Sans](https://github.com/lettersoup/Sofia-Sans) 5.3.1 from Fontsource, unchanged, and stay under the [SIL Open Font License](site/fonts/OFL.txt). GitHub Actions runs the tests on each pull request and publishes `main`.

Every page has `og:` tags, so that Facebook, Viber and the like show its title and a picture beside a link. The picture, `site/social/typikon-bg-v2.png`, is drawn by `social/make.js` in [cherkva/calendar](https://github.com/cherkva/calendar). Give a changed picture a new name, because Facebook keeps the old one under the old address.

## How the text was made

Claude transcribed each page by eye from its image. Gemini read the same pages separately. The two readings were then compared, and the differences that were not plain misreadings were checked on the scan.

No person has proofread the whole text, so an error that both readings share can remain. Check the scan before you rely on the exact wording of a passage.

## Known misprint in the Pascha table

The table on p. 510 gives 30 April as the old-style date of Pascha in row 16, column VI. The correct date is 23 April. In 1900–2099 it affects only 1916.
