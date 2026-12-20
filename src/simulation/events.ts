import type { Life } from './life.ts'

export const dates={peer:3,hack:10,family:21,rejection:35,workshop:52,referral:65,showcase:87}
export type EventId=keyof typeof dates|'feedback'
export type Effect={
  skill?:number, communication?:number, money?:number, energy?:number, trust?:number,
  reputation?:number, block?:number, english?:number
}
export type Choice={title:string, effect:Effect, outcome:string, blocked?:string, chance?:number}
export type Story={id:EventId,title:string,text:string,choices:Choice[]}

export function contact(s:Life){
  return ['Mika','Jules','Noor','Robin'][s.seed%4]
}

export function story(s:Life,releases:number):Story|null{
  const day=s.elapsed+1, peer=contact(s)
  const due=(id:keyof typeof dates)=>day>=dates[id] && s.flags[id]===undefined
  const invite=(id:EventId,title:string,text:string,...choices:Choice[]):Story=>({
    id,title,text,choices:choices.map(c=>({...c,blocked:
      s.money+(c.effect.money??0)<0?'Not enough credits':
      s.energy+(c.effect.energy??0)<0?'Too tired':undefined}))
  })
  if(s.flags.feedback===undefined && s.progress.some(n=>n>=2))
    return invite('feedback','One button too many',
      `${peer} tried your build. “I got lost on the first screen. Can we simplify it together?”`,
      {title:'Pair on a fix',effect:{block:1,energy:-10,trust:2,communication:2},outcome:`${peer} now tests your releases.`},
      {title:'Try a rewrite alone',effect:{skill:2},outcome:'A smaller interface works. You kept the block for your own plans.'})
  if(due('peer')) return invite('peer','A seat at the table',
    s.flags.feedback===0?`${peer} saved you a seat at the makers’ meetup after your fix.`:
      `${peer}, a local developer, has a spare meetup ticket. The last bus leaves early.`,
    {title:'Share the ride home',effect:{money:-8,trust:1,communication:3},outcome:'You traded notes on presenting unfinished work.'},
    {title:'Swap reading lists',effect:{skill:2},outcome:'A new guide makes debugging less mysterious.'})
  if(due('hack')) return invite('hack','Weekend hackathon',
    `${peer} needs someone to demo a transit map. English and communication improve the odds of a prize.`,
    {title:'Pitch together',effect:{energy:-25,block:1,trust:1,communication:3},
      chance:Math.min(85,35+s.english*2+s.communication),outcome:'You presented the map.'},
    {title:'Study the sample code',effect:{skill:4},outcome:'You adapted their map search and kept your afternoon free.'})
  if(due('family')) return invite('family','The router went quiet',
    'A replacement arrived with a surprise bill. Your family can split it if you handle setup.',
    {title:'Pay the bill',effect:{money:-55,reputation:2},outcome:'You covered the bill and kept the day free.'},
    {title:'Set it up together',effect:{block:1,skill:2},outcome:'A borrowed router gets everyone back online.'})
  if(due('rejection')) return invite('rejection','No place this round',
    'The community lab passed on your application. A reviewer offers notes, but a paid shift starts soon.',
    {title:'Ask what was missing',effect:{block:1,communication:5,trust:1},outcome:'The reviewer wants a clearer story. A speaking workshop opens later.'},
    {title:'Cover the shift',effect:{money:48,block:1},outcome:'You earned a cushion. The next open lab still welcomes you.'})
  if(due('workshop')) return invite('workshop','An open microphone',
    s.flags.rejection===0?'The reviewer invites you back to rehearse a demo.':'The makers’ group is hosting a practice night.',
    {title:'Rehearse a demo',effect:{block:1,communication:4,reputation:s.flags.rejection===0?5:2},outcome:'Your demo makes sense to first-time users.'},
    {title:'Help backstage',effect:{trust:1,skill:2},outcome:`${peer} appreciated the last-minute audio fix.`})
  if(due('referral') && releases>0 && s.trust>=3) return invite('referral','A warm introduction',
    `${peer} saw your release and offered to introduce you to a volunteer team. This is an introduction, not a job.`,
    {title:'Lead a review',effect:{block:1,trust:1,reputation:7},outcome:'The volunteers shared your project with their members.'},
    {title:'Take a small contract',effect:{money:95,communication:2},outcome:'The one-off contract covered a few expenses.'})
  if(due('showcase')) return invite('showcase','The neighborhood showcase',
    s.flags.referral===0?'The volunteer team brought a crowd to your table.':'The makers’ room has one table left. What will you share?',
    {title:'Tell your story',effect:{block:1,communication:5,reputation:2+releases*2},outcome:'People stayed to ask about your process.'},
    {title:'Run a repair table',effect:{money:65,trust:1},outcome:'Small fixes paid for supplies and built goodwill.'})
  return null
}
