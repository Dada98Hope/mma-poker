// What a fighter says, by temperament. `intro` at the weigh-in, `hit` after landing
// something big, `hurt` after taking it, `bell` between rounds.
export const LINES = {
  friendly: { intro: ['Good luck in there. I mean it.', 'Beers after, whoever wins?'], hit: ['Sorry, mate.', 'You okay?'], hurt: ['Lovely shot, that.', 'Ha! Good one.'], bell: ['Fun, isn’t it?', 'You’re good, you know.'] },
  dry: { intro: ['We both know how this goes.', 'I have a train at eleven.'], hit: ['That happens.', 'Noted?'], hurt: ['Hm.', 'Fine.'], bell: ['One of us is enjoying this.', 'Is it still raining out?'] },
  cocky: { intro: ['Remember my name. You’ll be asked.', 'I’ve warmed up on better.'], hit: ['Too easy!', 'Did you see that? I did.'], hurt: ['Lucky shot.', 'Didn’t feel a thing.'], bell: ['I’m only in second gear.', 'Tell your corner to bring a pillow.'] },
  grumpy: { intro: ['Let’s get it over with.', 'They woke me up for this?'], hit: ['Stay down.', 'About time.'], hurt: ['Every single time.', 'Typical.'], bell: ['My feet hurt.', 'Who picked this music?'] },
  chill: { intro: ['Easy does it.', 'Whatever happens, happens.'], hit: ['There it is.', 'Breathe.'], hurt: ['All good.', 'Okay, okay.'], bell: ['Nice pace.', 'No rush.'] },
  joker: { intro: ['Knock knock.', 'I told my mum you’d go easy.'], hit: ['Special delivery!', 'Mind the step!'], hurt: ['I meant to do that.', 'Which one of you hit me?'], bell: ['Same time next minute?', 'Is this seat taken?'] },
  nervous: { intro: ['Is it hot in here?', 'I’m fine. I’m fine.'], hit: ['Oh! It worked.', 'Did I do that?'], hurt: ['Oh no.', 'Not again, not again.'], bell: ['How many more of these?', 'Water. Please.'] },
  superstitious: { intro: ['I wrapped the left hand first. We’re good.', 'I dreamt about this.'], hit: ['I knew it. Full moon.', 'Lucky shorts!'], hurt: ['Who whistled in the dressing room?', 'It’s the thirteenth, isn’t it.'], bell: ['Don’t step on the line.', 'Third time’s the charm.'] },
  polite: { intro: ['An honour to share the cage.', 'May the better man win.'], hit: ['Pardon me.', 'Nothing personal.'], hurt: ['Well struck, sir.', 'Very good.'], bell: ['Well fought.', 'Thank you for the round.'] },
  dramatic: { intro: ['Tonight, one of us becomes a story.', 'I have waited my whole life for this.'], hit: ['Feel THAT!', 'And the crowd goes silent!'], hurt: ['Is this how it ends?!', 'My face! My beautiful face!'], bell: ['I can hear the crowd already.', 'They will write songs about this.'] }
};
