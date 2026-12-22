import type { Life } from './life.ts'

export const dates={peer:3,hack:10,family:21,rejection:35,workshop:52,referral:65,showcase:87}
export type EventId=keyof typeof dates|'feedback'
export type Effect={
  skill?:number, communication?:number, money?:number, energy?:number, trust?:number,
  reputation?:number, block?:number, english?:number
}
export type Choice={title:string, effect:Effect, outcome:string, blocked?:string, chance?:number}
export type Story={id:EventId,title:string,text:string,choices:Choice[]}

function checkChoice<T extends Choice>(s:Life,c:T):T{
  return {...c,blocked:s.money+(c.effect.money??0)<0?'Not enough credits':
    s.energy+(c.effect.energy??0)<0?'Too tired':undefined}
}

export function contact(s:Life){
  return ['Mika','Jules','Noor','Robin'][s.seed%4]
}

export function story(s:Life,releases:number):Story|null{
  const day=s.elapsed+1, peer=contact(s)
  const due=(id:keyof typeof dates)=>day>=dates[id] && s.flags[id]===undefined
  const invite=(id:EventId,title:string,text:string,...choices:Choice[]):Story=>({
    id,title,text,choices:choices.map(c=>checkChoice(s,c))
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

type OpportunityChoice=Choice & {builds?:number}
type Invitation={
  title:string,text:string,day:number,eligible:(s:Life,releases:number)=>boolean,
  choices:OpportunityChoice[]
}
const invitations={
  codeCircle:{
    title:'Open code circle',text:'An online study group is comparing ways to solve the same exercise.',
    day:2,eligible:s=>!s.enrolled,
    choices:[
      {title:'Work through the harder exercise',effect:{block:1,energy:-26,skill:4},outcome:'You wrote a solution and tested the edge cases.'},
      {title:'Explain a solution to the group',effect:{block:1,energy:-14,skill:1,communication:2},outcome:'Your explanation helped someone debug their version.'}
    ]
  },
  campusClinic:{
    title:'Campus project clinic',text:'The university lab has an open bench and needs help with the public demo.',
    day:2,eligible:s=>s.enrolled,
    choices:[
      {title:'Reserve the lab bench',effect:{block:1,money:-16,energy:-24,skill:5},outcome:'You reproduced a bug with the lab equipment.'},
      {title:'Help with the public demo',effect:{block:1,energy:-18,skill:2,communication:2},outcome:'Visitors showed you where your explanation needed work.'}
    ]
  },
  mentor:{
    title:'A mentor’s office hour',text:'A developer you met offers feedback on either your code or your next career conversation.',
    day:3,eligible:s=>s.trust>=1&&s.skill>=4,
    choices:[
      {title:'Bring a code sample',effect:{block:1,energy:-23,skill:4,trust:1},outcome:'You learned how to narrow down an intermittent bug.'},
      {title:'Practice introducing yourself',effect:{block:1,energy:-16,communication:3,trust:1},outcome:'You left with a clearer introduction and a standing contact.'}
    ]
  },
  hackSprint:{
    title:'Community hackathon',text:'The organizers need a prototype builder and someone to present the finished demo.',
    day:4,eligible:s=>s.skill>=6,
    choices:[
      {title:'Build the prototype',effect:{block:1,energy:-35,skill:5,trust:1},outcome:'Your team got a working prototype into the demo.'},
      {title:'Present the demo',effect:{block:1,energy:-22,communication:3,reputation:3},outcome:'You explained the demo and fielded questions from the room.'}
    ]
  },
  collaboration:{
    title:'A shared build session',text:'Your peer can help ship the selected project or review the code with you.',
    day:4,eligible:(s,releases)=>s.trust>=2&&releases<s.progress.length&&s.progress[s.active]>0,
    choices:[
      {title:'Ship together',effect:{block:1,energy:-28,trust:1,communication:2},builds:2,outcome:'You made progress together on the selected project.'},
      {title:'Review the code together',effect:{block:1,energy:-18,skill:3,communication:1},outcome:'You left with a short list of fixes and a better testing method.'}
    ]
  },
  freelance:{
    title:'A freelance repair',text:'A local client needs a site fixed. They can pay for a quick repair or credit you on a public write-up.',
    day:5,eligible:s=>s.skill>=8,
    choices:[
      {title:'Take the rush fee',effect:{block:1,energy:-32,money:54},outcome:'The client paid when the repair went live.'},
      {title:'Publish the case study',effect:{block:1,energy:-24,money:18,skill:2,reputation:4},outcome:'You documented the fix and took the smaller fee.'}
    ]
  },
  warmIntro:{
    title:'A referral from a peer',text:'A peer who knows your work can introduce you to an engineering team at a review session.',
    day:6,eligible:(s,releases)=>releases>=1&&s.trust>=3&&!s.career.applications.employee?.accepted,
    choices:[
      {title:'Walk the team through your release',effect:{block:1,energy:-25,communication:3,reputation:6},outcome:'The engineers shared your release and how you explained it.'},
      {title:'Join the review and take notes',effect:{block:1,energy:-14,skill:3,trust:1},outcome:'You left with concrete feedback and a closer peer connection.'}
    ]
  },
  mockInterview:{
    title:'Mock technical interview',text:'A hiring volunteer can rehearse a debugging question or a team handoff with you.',
    day:7,eligible:(s,releases)=>s.skill>=14&&releases>=1&&!s.career.applications.employee?.accepted,
    choices:[
      {title:'Debug out loud',effect:{block:1,energy:-30,skill:5,communication:1},outcome:'You practiced showing how you isolated the fault.'},
      {title:'Rehearse a team handoff',effect:{block:1,energy:-20,communication:4},outcome:'You practiced explaining what changed, what shipped and what still needed work.'}
    ]
  },
  userCalls:{
    title:'Early conversations with users',text:'People who face your startup’s problem can make time to talk before you validate the MVP.',
    day:5,eligible:s=>!!s.career.problem&&!s.career.proof,
    choices:[
      {title:'Interview users with your peer',effect:{block:1,energy:-23,trust:2,communication:2},outcome:'You agreed on which problem users want solved first.'},
      {title:'Analyze workarounds on your own',effect:{block:1,energy:-18,skill:3},outcome:'You found a simpler way to handle a common case.'}
    ]
  },
  demoNight:{
    title:'Founder demo night',text:'A local group can host your demo or pay a small stipend for running their setup.',
    day:7,eligible:s=>s.career.mvp&&!s.career.applications.founder?.accepted,
    choices:[
      {title:'Demo your MVP',effect:{block:1,energy:-28,communication:3,reputation:7},outcome:'The organizers shared your demo. The audience asked what users actually tried.'},
      {title:'Run the event setup',effect:{block:1,energy:-24,money:35,trust:1},outcome:'You earned a stipend and got to know another builder.'}
    ]
  }
} satisfies Record<string,Invitation>

export type OpportunityId=keyof typeof invitations
export type OpportunityHistory={last:number|null,answers:Partial<Record<OpportunityId,number>>}
export const opportunityCooldown=3

export function validOpportunityHistory(history:OpportunityHistory,elapsed:number){
  if(!history||!history.answers||typeof history.answers!=='object'||Array.isArray(history.answers)) return false
  const answers=Object.entries(history.answers)
  return (answers.length===0?history.last===null:
    Number.isSafeInteger(history.last)&&history.last!>=1&&history.last!<=elapsed) &&
    answers.every(([id,n])=>Object.hasOwn(invitations,id)&&(n===0||n===1||n===2))
}

export function invitationsFor(s:Life,releases:number){
  const {last,answers}=s.opportunityHistory
  if(last!==null&&s.elapsed-last<opportunityCooldown) return []
  const decline:OpportunityChoice={title:'Decline',effect:{},outcome:'You passed on the invitation.'}
  return (Object.keys(invitations) as OpportunityId[]).flatMap((id,index)=>{
    const offer=invitations[id] as Invitation
    // Keep invitation dates independent of the RNG cursor used by interviews and prizes.
    const delay=s.journey?((Math.imul(s.seed^(s.seed>>>16),0x45d9f3b)>>>((index*3)%24))%3):0
    if(Object.hasOwn(answers,id)||s.elapsed+1<offer.day+delay||!offer.eligible(s,releases)) return []
    return [{id,title:offer.title,text:offer.text,choices:[...offer.choices,decline].map(c=>checkChoice(s,c))}]
  })
}
