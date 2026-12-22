import type { Life } from './life.ts'

export const milestones = {
  release: {route:'shared', title:'First portfolio release', detail:'A working project is public. Its perk now applies.'},
  english: {route:'shared', title:'New English proficiency', detail:'Your practice reached a new level used by career opportunities.'},
  paidCraft: {route:'shared', title:'Paid for your skills', detail:'A client or learner paid for your professional work.'},
  trustedPeer: {route:'shared', title:'A peer who knows your work', detail:'You built trust by working together or sharing released work.'},
  contract: {route:'employee', title:'First developer contract', detail:'A local or remote role raises your paid shift rate.'},
  peerReview: {route:'employee', title:'Portfolio in front of a team', detail:'You presented a release through a peer referral and earned professional visibility.'},
  interview: {route:'employee', title:'On-site interview', detail:'You met LarkSpline’s requirements and made your case.'},
  jobOffer: {route:'employee', title:'On-site engineering offer', detail:'LarkSpline offered you a place in the Bay Area.'},
  cofounder: {route:'founder', title:'A cofounder joins', detail:'Share unspent MVP costs and strengthen your rollout pitch.'},
  mvp: {route:'founder', title:'Working MVP', detail:'Your product is ready to test with users.'},
  validated: {route:'founder', title:'Validated with users', detail:'A live trial or paid pilot gave you evidence for the accelerator pitch.'},
  demo: {route:'founder', title:'MVP in front of an audience', detail:'You presented at founder demo night and earned professional visibility.'},
  foundryInvite: {route:'founder', title:'Accelerator invitation', detail:'Copper Skylark Foundry offered you an in-person place.'},
  arrival: {route:'shared', title:'Established in the Bay Area', detail:'You secured an in-person place and reached the Bay Area.'},
} as const
export type Milestone = keyof typeof milestones
const ids=Object.keys(milestones) as Milestone[]

export function englishGoal(s:Life){
  return s.character.english==='beginner'?{level:'B1',value:8}:
    s.character.english==='intermediate'?{level:'B2',value:12}:null
}

export function evidence(s:Life,releases:number):Record<Milestone,boolean>{
  const c=s.career, a=c.applications, answers=s.opportunityHistory.answers
  const language=englishGoal(s)
  return {
    release: releases>0,
    english: !!language&&s.english>=language.value,
    paidCraft: answers.freelance===0||answers.freelance===1||s.flags.referral===1||
      s.journal.some(entry=>/^Day \d+ · (Coach for pay|Local shift|Remote shift) · /.test(entry)),
    trustedPeer: s.trust>=2&&(releases>0||s.flags.feedback===0||answers.collaboration===0||answers.userCalls===0),
    contract: !!(a.local?.accepted||a.remote?.accepted),
    peerReview: answers.warmIntro===0,
    interview: !!a.employee,
    jobOffer: !!a.employee?.accepted,
    cofounder: c.partner,
    mvp: c.mvp,
    validated: !!c.proof,
    demo: answers.demoNight===0,
    foundryInvite: !!a.founder?.accepted,
    arrival: !!c.win,
  }
}

export function trackMilestones(s:Life,releases:number):Life{
  const proof=evidence(s,releases)
  const earned=ids.filter(id=>proof[id]&&!s.milestones.includes(id))
  return earned.length?{...s,milestones:[...s.milestones,...earned]}:s
}

export function validMilestones(value:unknown):value is Milestone[]{
  return Array.isArray(value)&&value.length<=ids.length&&new Set(value).size===value.length&&
    value.every(id=>typeof id==='string'&&Object.hasOwn(milestones,id))
}

export function newlyEarned(before:Life,after:Life){
  return after.milestones.filter(id=>!before.milestones.includes(id))
}
