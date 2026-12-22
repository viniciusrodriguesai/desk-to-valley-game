import { createPractice, hudTopics, parents, sections, type Topic } from '../simulation/practice.ts'
import { foundry, relocationCosts } from '../simulation/career.ts'
import { blocks, previewMove, projects, type Life, type Overnight } from '../simulation/life.ts'
import { el, feedback, overnightSummary } from './hud'

function explanations(s:Life):Record<string,string>{
  return {
    Day:'You have 100 days before your first recap. Keep playing afterward or choose Replay. Use the gold button to move through this guide.',
    Blocks:'The last block ends the day. Each morning you get all your blocks back. Low income gives you two per day, middle or high gives you three.',
    Energy:'Study spends 20 energy, even on the last block. Then you recover up to 60 overnight, capped at 100. Rest ends the day early and refills energy to 100 before chores.',
    Skill:'Skill measures programming. Study and Code raise it. More skill opens jobs and raises your pay.',
    Credits:'Living costs 12 credits (¢) nightly. Weekly support helps cover it. If you’re short, chores cost 15 energy.',
    Pause:'Pause or Esc opens the game menu for settings or another tutorial. During practice, Esc asks before you leave.',
    Study:'Spend 1 block and 20 energy for +1 programming skill. You can also select the desk or books in your room. Use Practice Study to try it with Alex.',
    Code:'Spend 1 block and 40 energy for +3 programming skill and one build on your active project. The first build creates a prototype. The computer in your room also runs Code.',
    Rest:'Use the bed or Rest to end today early and refill energy to 100 before chores. Spending the last block instead restores up to 60 energy.',
    Laptop:'Open Laptop or press L to see six tabs. You can review earlier lessons for free. Use the gold button to return to your current lesson.',
    Today:'Choose how to spend your blocks. Check the cost and reward before selecting an activity. Study, Code and Rest work here too.',
    Freelance:`Take a paid shift. Skills and releases can raise your rate. For Alex, that means ${previewMove(s,'work')}.`,
    Network:`Spend 1 block and 15 energy for +2 communication. Your first meetup also builds trust. Alex has ${s.communication} communication.`,
    'Practice English':'Spend 1 block and 15 energy. Every four practices raise your English level, up to C2. Better English opens more jobs.',
    'University lab':'Enroll first. A lab costs 1 block, 25 energy and 8 credits for +4 programming skill and +2 communication.',
    Enroll:'Pay 60 credits to unlock university labs. Characters on the university path start enrolled.',
    Withdraw:'Withdraw replaces Enroll while at university. You keep your skills, lose lab access and pay 60 credits to return.',
    Plans:'Preview a routine using today’s remaining blocks. Check the projected day, energy, credits and progress before committing.',
    Routine:'Build & earn pairs Code with a paid shift. Choose another routine to focus on projects, networking, English, university or income.',
    'Up to':'Choose 1, 3 or 7 days. Each day follows the routine, then rests if time remains. The preview includes living costs and weekly support.',
    'Run plan':'Run plan spends blocks. Plans pause for prototypes, releases, messages, unmet requirements or the recap. Cancel plan returns to Today for free.',
    Projects:`${projects[0].name} · ${s.progress[0]}/${projects[0].goal} builds. Code fills the bar. The last build releases the project and earns a perk, trust and reputation.`,
    'Switch project':'Select Switch project under another unfinished idea. Your builds stay saved. Code now works on the new project.',
    Career:'Win by living in the Bay Area with an on-site engineering offer or an accelerator invitation. Local and remote work can help fund the move.',
    LarkSpline:'Employee path · Reach 65 programming, B2 English, 8 communication and two releases. Interview for the on-site role. A referral and reputation improve your odds.',
    'Start a company':'Founder path · Choose one problem for this run, Corner shops or Shift swaps. You can still apply for jobs.',
    'Build the MVP':'Build a working product with programming skill, credits, energy and a block. Invite a cofounder at 3 trust to split the build cost.',
    'Run a live trial':'Watch users try your product. A trial needs 8 communication and strengthens a pitch about a user’s experience.',
    'Pay for a pilot':'Spend 80 credits to test with a group instead. A paid pilot strengthens a rollout pitch.',
    'Pitch your startup':`Show a validated MVP to ${foundry}. You need B1 English and 6 communication. Choose a user story or rollout plan. You can retry after a decline.`,
    AlderPivot:'Interview for local support work. An accepted offer turns Freelance into Local shift and adds 18 credits per shift.',
    BrackenSpoke:'Interview for remote web work. Remote shift adds 40 credits per shift. Only your best rate applies. Remote work alone cannot win.',
    'Visit as a tourist':'A round trip costs 90 credits and one block. Your residence stays the same, so visiting cannot win.',
    'Plan your move':`After an on-site offer or accelerator invitation, use Career to move. Budget ${relocationCosts.domestic} credits from the US or ${relocationCosts.international} from abroad. Already in the Bay Area? The offer wins immediately.`,
    Inbox:'Answer pending invitations before acting again. Compare costs before choosing. A release and 3 trust can earn a peer referral from day 65.',
    Journal:'Review your history, choices, English, communication, reputation and releases. You can still open Journal while an invitation is waiting.'
  } satisfies Record<Topic,string>
}

// Reuse the HUD artwork and laptop labels without attaching any live game handlers.
export function tutorial(){
  const dialog=el('guide') as HTMLDialogElement
  const sample=el('sample'), practice=el('practice'), leave=el('leaveGuide')
  const stage=el('stage'), restart=el('guideRestart'), laptop=el('practiceLaptop')
  const action=el('guideAction')
  const confirm=el('guideConfirm') as HTMLDialogElement, accept=el('guideLeave')
  const topics=new Map<string,HTMLButtonElement>()
  function topic(group:string,label:string){
    const button=document.createElement('button')
    button.textContent=label
    el(group).append(button)
    topics.set(label,button)
    return button
  }
  for(const label of hudTopics){
    const button=topic('sample',label)
    button.setAttribute('aria-label',label)
    if(label==='Pause') button.replaceChildren(el('pause').querySelector('svg')!.cloneNode(true))
  }
  topics.get('Energy')!.className='mint'
  topics.get('Skill')!.className='purple'
  topics.get('Credits')!.className='gold'
  for(const source of el('actions').querySelectorAll('button')){
    const label=source.getAttribute('aria-label')!
    const button=topic('practiceActions',label)
    button.dataset.try=label.toLowerCase()
    button.setAttribute('aria-keyshortcuts',source.getAttribute('aria-keyshortcuts')!)
    button.prepend(source.querySelector('svg')!.cloneNode(true))
  }
  for(const tab of el('laptop').querySelectorAll('nav button')) topic('practiceTabs',tab.textContent!)
  for(const name of parents.keys()) topic('practiceMoves',name)

  return (from:HTMLElement)=>{
    const run=createPractice()
    function show(focus=action,previousPractice=false,nights:Overnight[]=[]){
      el('practiceNight').innerHTML=nights.map(overnightSummary).join('')
      const s=run.state, label=run.selected, target=run.target!
      const parent=parents.get(target)
      const section=Object.hasOwn(sections,label)?label:parents.get(label)??parent
      const via=parent&&section!==parent&&section!==target
        ?[parents.get(parent),parent].find(name=>name&&name!==section)
        :undefined
      laptop.hidden=!run.isUnlocked('Today')
      el('practiceMoves').hidden=!section||!sections[section as keyof typeof sections].length
      stage.textContent=`Practice · ${run.number}/${run.total}`
      topics.get('Day')!.textContent='Day '+s.day
      topics.get('Blocks')!.textContent=(blocks(s)-s.block)+' left'
      topics.get('Energy')!.textContent='Energy '+s.energy
      topics.get('Skill')!.textContent='Skill '+s.skill
      topics.get('Credits')!.textContent='¢ '+s.money
      for(const [name,button] of topics){
        if(parents.has(name)) button.hidden=name!==section&&parents.get(name)!==section
        button.classList.toggle('guideParent',name===via)
        button.disabled=!run.isUnlocked(name)
        button.setAttribute('aria-pressed',String(name===label))
        if(name===target) button.setAttribute('aria-current','step')
        else button.removeAttribute('aria-current')
      }
      el('lesson').textContent=label
      el('instruction').textContent=explanations(s)[label]
      const reviewing=label!==target, final=run.number===run.total
      action.textContent=reviewing?'Return to current lesson':final?'Finish tutorial':run.practical?'Practice '+target:'Continue'
      // A press belongs to the lesson it started on. A shortcut can change it
      // before release, even though the same button remains under the pointer.
      let pressed=false
      action.onpointerdown=()=>{pressed=ready}
      action.onclick=e=>{
        if(e.pointerType ? !pressed : !ready&&!e.isTrusted) return
        // A mouse double-click on Study must not also pay for Code.
        if(previousPractice&&run.practical&&e.pointerType==='mouse'&&e.detail===2) return
        const practiced=!reviewing&&run.practical
        const nights:Overnight[]=[]
        if(reviewing) run.select(target)
        else if(final) return askToLeave(true)
        else run.execute(target,nights)
        // Coalesce a burst until the next lesson can be displayed. Native
        // keyboard activation is already gated on key repeat in controls.ts.
        ready=false
        requestAnimationFrame(()=>{ready=true})
        show(action,practiced,nights)
      }
      focus.focus()
    }
    let ready=true
    function start(){
      run.restart()
      el('guideOffer').hidden=true
      stage.hidden=restart.hidden=sample.hidden=practice.hidden=false
      leave.textContent='Exit tutorial'
      show()
    }
    for(const [name,button] of topics){
      button.onclick=()=>{
        run.select(name)
        show(name===run.target?action:button)
      }
    }
    function askToLeave(finished=false){
      el('guideQuestion').textContent=finished?'Finish tutorial?':'Leave tutorial?'
      accept.textContent=finished?'Finish tutorial':'Leave tutorial'
      accept.onclick=()=>{
        if(finished) run.execute(run.selected)
        confirm.close()
        dialog.close()
        from.focus({preventScroll:true})
        if(from===el('hud')) feedback('Open Laptop → Career for your next step')
      }
      confirm.showModal()
    }
    el('guideCancel').onclick=()=>confirm.close()
    restart.onclick=start
    leave.onclick=()=>askToLeave()
    dialog.oncancel=e=>{e.preventDefault();askToLeave()}
    el('guideOffer').hidden=false
    stage.hidden=restart.hidden=sample.hidden=practice.hidden=true
    leave.textContent='Skip tutorial'
    el('lesson').textContent='Your road to Silicon Valley'
    el('instruction').textContent='Win by living in the Bay Area and earning an on-site engineering offer or a startup accelerator invitation. Practice with Alex without changing your save.'
    action.textContent='Start tutorial'
    action.onclick=start
    dialog.showModal()
    action.focus()
  }
}
