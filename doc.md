# Wired documentation

There is the world around us, a world of people, tactile sensation, and culture. There is the wired world, inside a computer, of images, personalities, virtual experiences, and a culture all of its own.

Wired is a small, offline micro-posting app. This page explains how to write, edit and search posts, how to talk to Lain and how to play the number game.

## 1. Writing posts and the buttons

- **Text box (bottom):** type your post here. There is no character limit. Each emoji counts as one character.
- **Settings (gear):** opens a menu with Light mode, Dark mode, Color mode and Script files. Color mode opens six colour themes: Chaos (dark), Snow (light), Forest, Ocean, Ember and Neon (a dark cyberpunk theme with neon pink and phosphor green). The theme choice is saved in this browser and is also used on the documentation pages. Script files opens the page described in section 9.
- **Magnifier (Search):** opens the search page (see section 2).
- **Plus (+):** opens a menu with *Files* and *Sound file*. With Files, pick one photo, one video or one PDF. With Sound file, pick one sound file (mp3, m4a, aac, wav or ogg) from the Files browser. A post can have only one attachment.
- **Post header:** the date and time, and on the right a *Share* button (Chevron ›, opens the iPhone share sheet with the post's text and its picture, video, PDF or sound file, so you can send them to another app, such as Claude), a *Copy* button (copies the post text), a download button and a full-screen button (shows the post full screen). The download button saves the post's picture, video, PDF or sound file, or a text-only post as its LainScript file. A line separates the header, the text and the Tokens and Chars line.
- **Arrow (↑, orange):** saves your post. It appears at the bottom of the list, with the newest post closest to the text box.

**Edit a post:** tap it. Its text loads into the text box. Change it and save. The post shows *Edited* and the new time only if the text, photo, video, PDF or sound file really changed.

**Delete a post:** swipe it to the left and tap the red trash button.

**Scroll:** swipe up and down in the list. The scrollbar is hidden.

## 2. Search

- The round back button on the left returns to the posts.
- Type in the search field (placeholder "Search text or emoji") to find posts by their text or emoji.
- The *Edited* button shows only posts that were edited.
- Results work like posts: tap one to load it into the text box, or swipe it to delete it.

## 3. LainScript

Type these marks in your post. The text box stores what you type; the list shows the formatted result.

| You type | You get |
| --- | --- |
| `**bold**` | **bold** |
| `*italic*` | *italic* |
| `~~text~~` | ~~text~~ |
| {% raw %}`{{text}}`{% endraw %} | inline code |
| `[text](https://example.com)` | a link that opens in the browser |
| `# Title` | a heading (start of a line) |
| `- item` | a list item with a dot |
| `> quote` | a quote (start of a line) |
| `\|\|text\|\|` | a spoiler: hidden under a black bar, tap it to show the text, tap again to hide it |

**Code over several lines:** put {% raw %}`{{`{% endraw %} alone on a line, your code on the lines below, and {% raw %}`}}`{% endraw %} alone on the last line. The code box has a *Copy* button and a full-screen button.

{% raw %}
```text
{{
#include <stdio.h>

int main() {
    printf("Hello World!\n");
    return 0;
}
}}
```
{% endraw %}

Code between {% raw %}`{{`{% endraw %} and {% raw %}`}}`{% endraw %} is coloured automatically: keywords (C and Arm pseudocode), `#include` lines, strings, escapes like `\n`, numbers, and comments.

Only web addresses starting with http or https become links. Anything typed as HTML shows as plain text.

## 4. Talking to Lain

Lain is a simple helper. She does not understand meaning. She looks at your older posts for shared words and answers from them.

- **Start the post with** `@lain` or `@👩🏻`, for example `@lain what did I do with my dog`. Written anywhere in a post, `@lain` is a mention link that opens the posts mentioning lain (section 10).
- **Her reply** is a new post that starts with `👩🏻Lain:`.
- **Matches:** she takes up to three older posts that share words with your question, best match first. Posts with the same start are merged: *I like Soda* and *I like Monster Energy* become *You like Soda and Monster Energy.*
- **Pronouns:** *I* becomes *You*, *my* becomes *your*, and the last *you* becomes *I* (when it is the subject, such as after *when* or *do*) or *me* (otherwise).
- **Emoji questions:** a question of only table emoji gets their words. `@👩🏻 🌱?` is answered with *Vegan*. Emoji can be joined with *and*, for example `@👩🏻 😈⚡️ and 🍏🎧?`.
- **No match:** *👩🏻Lain: "Ugh! You confuse me. 🌀"*

### Fixed replies

These questions always get the same reply. Capitals and punctuation do not matter.

| You ask | Lain replies |
| --- | --- |
| `@lain I love you` | 👩🏻Lain: "💕 I love you too" |
| `@lain I hate you` | 👩🏻Lain: "😭 Why you hate me?" |
| `@lain Friends?` | 👩🏻Lain: "Yes 🥰" |
| `@lain Where am I?` | 👩🏻Lain: "No matter where you are, everyone is connected." |
| `@lain Who are you?` | 👩🏻Lain: "People only have substance within the memories of other people. And that's why there were all kinds of mes. There weren't a lot of mes per se, I was just inside all sorts of people, that's all." |

## 5. Playing games with Lain

Games are a separate category. Each game turn is a new post. Lain answers in a new post.

1. Post `@👩🏻💻`. Lain asks: *"Which game do you want to play?"*
2. Post `gn` (short for guessing numbers). Lain thinks of a number from 1 to 100.
3. Post your guesses, one number per post. Lain answers *"Higher"* or *"Lower"*, shows your previous guesses, and tells you how many turns are left.

- **Turns:** you have 10 guesses. The game ends when you find the number or run out of turns.
- **Invalid input:** anything that is not a number from 1 to 100 does not use a turn.
- **Answers:** every answer of Lain is written in quotation marks.
- **Repeated guess:** a number you already tried does not use a turn.
- **Leaving a game:** a post that starts with `@lain` asks a normal question and ends the game. Post `@👩🏻💻` again to start a new game.

## 6. Emoji table

Lain reads each emoji as its word. Words start with a capital letter in her replies. The table is part of the app; it does not change on your phone.

[Open the full emoji table](emoji_table.md) (all emoji and their words, with the plural rule).

**Plural:** when a question has exactly three of the same emoji, Lain answers with the plural. `@👩🏻 🐈🐈🐈?` gets *"Cats"*. Two or four of the same emoji are answered one word each, for example *"Cat Cat"*.

## 7. Good to know

- **Counts:** under each post, a line shows the number of characters (an emoji counts as one) and a rough token estimate of about one token per four characters. It is an estimate, not the count of any particular AI model.
- **Storage:** posts are saved in the browser on this device. There is no account and no internet connection is needed. Clearing the website data of this page in the browser deletes all posts.
- **Pictures and videos:** pictures are made smaller automatically. Videos can be up to 1.5 MB. A video post shows its first frame as a picture, and the Play button plays the video. Tapping the video itself does not open the post for editing.
- **Sound files:** mp3, m4a, aac, wav or ogg, up to 8 MB. The post shows the cover picture from the file's ID3 tags, with the title under it, then the artist, album and year in one row, then the length. The round Play button in the bottom right corner of the cover plays the track; while it plays, the button shows a pause button. Only one track plays at a time. A file without a cover shows a ♪ sign, and its title is taken from the file name when it has no title tag. Tapping anywhere else on the post opens it for editing.
- **PDFs:** up to 1 MB. A PDF post shows its first page as a picture. Tap *Open PDF* to read the whole file. Saved PDFs take up browser storage, so a few large ones can fill it; then saving fails with a message.
- **Version:** the line under the text box shows the year and the version. Layer:01 means work in progress. The last number goes up with each new build.
- **Disclaimer:** [read the disclaimer](disclaimer.md) about the heavy development of this project.
- **Not yet:** Lain only matches words.

## 8. How Wired was made and tested

Wired is a vibe coding project, built with Claude Haiku 5.5 by Anthropic. The code was written by describing the wanted behaviour in plain language, then testing and refining it step by step. Find out more about Claude at [claude.ai](https://claude.ai).

Tests were run in headless Chromium with Playwright: 50 engine unit tests, comparisons of the Lain answers and the game against earlier versions, and checks of PDF attachments and the character and token counts. Safari on iPhone has not been fully tested yet.

## 9. Script files

Open the settings menu and tap *Script files*. Each file shows its first words; its name is below them. The files are sorted by date, newest first: a year heading appears when the year changes, and a day label (for example *2 Dec*) appears when the day changes.

The page lists four groups:

- **LainTexts** (`.lt` files)
- **LainCodes** (the code blocks of the posts, newest first, then the `.lc` files)
- **LainArchive** (the old versions of edited text posts)
- **LainMedia** (the pictures, videos, sound files and PDFs of the posts, newest first, then the uploaded media files; each has a small thumbnail: a picture, the first frame of a video, the cover of a sound file (a sound file without a cover shows the word Sound), or the first page of a PDF)

Tap a group to see its files, and tap a file name to read it full screen. Nothing in the file is run.

- **Text posts** are saved as LainText files (`.lt`). An edited post gets a new file, and the old version is kept in the archive. Deleting a post deletes its file.
- **Upload:** on the Script files page itself (not inside one of its subpages), tap the upload button at the top and choose a file. Text files (`.txt`, `.md`) are saved as `.lt`. Code files (`.json`, `.css`, `.html`, `.xml`, `.js`) are saved as LainCode (`.lc`), and shown as a code box.
- **Media:** videos, PDFs and pictures are saved as LainMedia (`.lm`). Videos up to 1.5 MB, pictures up to 1.5 MB, PDFs up to 1 MB. Other file types cannot be uploaded.
- **Names** are the date and time of saving, for example `30112026101907.lt`. The original file name is not kept.
- **Download:** every file has a download button. It opens the share sheet, where you can save the file to Files or send it.

## 10. Mentions and hashtags

- **@name:** write @ and a name in a post, for example `@Anna`. The name becomes a link. Tap it to see every post that mentions it, newest first. `@lain` works the same way.
- **#word:** write # and a word, for example `#navi`. Tap it to see every post with that hashtag. Capitals do not matter: `#Navi` and `#navi` are the same.
- An address such as `anna@example.com`, a # inside a web address, or a word stuck to another word (`a#navi`) stays plain text.
- Lain's own replies are not listed on these pages.

## 11. Backup

Open the settings menu and tap *Backup*. Wired saves every file you made in one ZIP file:

- your text posts, as text files
- the pictures, videos, sound files and PDFs of your posts
- your Script files (LainTexts, LainCodes, LainArchive and the uploaded LainMedia files)

The ZIP file is named `lainBackup_DDMMYYYYHHMMSS.zip`, for example `lainBackup_02122026214800.zip`. Lain's replies are not included. The file opens in the share sheet, so you can save it to Files or send it; where there is no share sheet, it is downloaded.

If a video cannot be found in the browser's database, the backup still runs. Wired then tells you how many videos are missing from the backup.

## More pages

- [Frequently asked questions](faq.md)
- [Emoji table with all words](emoji_table.md)
- [Lain License 1.0](license.md)
- [Disclaimer](disclaimer.md)
