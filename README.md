# Combat Tags

**Version 0.3.0** · Foundry VTT V14 · DC20 and D&D 5e

When initiative is rolled, every player sees the **tags** of the fight ahead: short notes on what kind of enemies and battle this is (Cunning, Ruthless, Lair, Boss, Minion, Initiative Flux...). They tell the players what to expect without giving away a stat block.

## Installation

In Foundry, go to **Add-on Modules → Install Module** and paste this into **Manifest URL**:

```
https://github.com/tylerzmcgrew/combat-tags/releases/latest/download/module.json
```

Or download `combat-tags.zip` from the [latest release](https://github.com/tylerzmcgrew/combat-tags/releases/latest) and unzip it into a folder named `combat-tags` inside your Foundry `Data/modules/` folder (the folder name must match, or Foundry will not update it).

Enable **Combat Tags** in your world.

## What it does

- **Creatures carry tags.** Give a creature its tags once (the **Combat Tags** button in its sheet's header menu, or right-click it in the Actors sidebar). Every combat it joins gathers them.
- **Tags are sorted into groups:** How they fight (Idiotic, Cunning, Master Mind), What they want (Merciful, Ruthless, Bloodlust, Humiliation), Their abilities (Combo, Cascading Combo, Destroyer, Player, Mana Adept, Stamina Adept; Spellcaster and Recharge in D&D 5e), Initiative (Initiative Flux, Initiator), Who you face (Boss, Minion) and Battlefield (Lair). Each group has its own colour, everywhere the tags appear.
- **The GM adjusts each combat.** The tag strip at the top of the combat tracker has an edit button: tick tags to add to this fight, untick gathered ones to leave them out. Tags that can't go together (Idiotic / Cunning / Master Mind, Merciful / Ruthless / Bloodlust, Combo / Cascading Combo) are greyed out in the picker and shown in red on the tracker if they meet.
- **The players see them when initiative is rolled** (or when the combat starts, or only when the GM clicks the eye: a setting). They appear as a banner at the top of the screen, a chat card with what each tag means, and on the combat tracker; hover a tag to read it again.
- **Always in view.** During the fight the tags stay on screen: just under the portraits of the **Carousel Combat Tracker** if you use it, otherwise at the top of the screen. Nobody has to open the combat tracker to check them.
- **Initiative Flux** really rerolls everyone's initiative at the start of each new round (a setting can turn this off).
- **Your own tags.** Settings → Combat Tags → Tags lets you rename, reword, re-icon, regroup, add and remove tags and choose which ones can't go together.

The tags and their meanings come from the *Initiative Combat Tags* document for DC20. In a **D&D 5e** world they use 5e's own words: **Mana Adept** becomes **Spellcaster**, **Stamina Adept** becomes **Recharge** (abilities that recharge on a 5–6 or work a few times a day), **Boss** means Legendary Actions, Legendary Resistance or Lair Actions instead of DC20's action points, and Lair, Initiator, Player and Minion are reworded to match. A tag you have renamed or reworded yourself keeps your words.

## Settings

| Setting | Description | Default |
| --- | --- | --- |
| Tags | Edit the list of tags. | The 18 tags |
| When the players see the tags | When initiative is first rolled, when the combat starts, or only when the GM shows them. | Initiative |
| Show a banner | A banner with the tags at the top of everyone's screen. | On |
| Banner time (seconds) | How long the banner stays up. | 15 |
| Show the tags on screen | Keep the tags in view during the fight (under the Carousel Combat Tracker, or at the top of the screen). | On |
| Post them in chat | A chat card listing the tags and what they mean. | On |
| Initiative Flux rerolls initiative | Reroll everyone's initiative each new round in a combat with that tag. | On |

## Translations

All the module's text is in [`lang/en.json`](lang/en.json). To translate it, copy that file (for example to `lang/de.json`), translate the text on the right of each line (keep the words in `{braces}` as they are), and open a pull request or an issue with the file.

## Support

Open an issue at <https://github.com/tylerzmcgrew/combat-tags/issues> with your Foundry version, game system and version, active modules and any console (F12) errors.

## Changelog

What changed in each version: [CHANGELOG.md](CHANGELOG.md).

## AI assistance

This module was written with AI assistance (Claude, by Anthropic). The author describes what it should do, tests it in Foundry and maintains it.

## License

MIT. See [LICENSE](LICENSE).
