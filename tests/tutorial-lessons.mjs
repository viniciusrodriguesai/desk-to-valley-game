// Player-facing order and one learning outcome per stop, independent of the guide.
export const lessons={
  Day:/100 days/i, Blocks:/two|2/, Energy:/rest/i, Skill:/programming/i, Credits:/12/, Pause:/menu/i,
  Study:/20 energy/i, Code:/build/i, Rest:/refill/i, Laptop:/tabs/i,
  Today:/block/i, Freelance:/credits/i, Network:/communication/i,
  'Practice English':/level/i, 'University lab':/enroll/i, Enroll:/60/, Withdraw:/skills/i,
  Plans:/routine/i, Routine:/Build & earn/i, 'Up to':/1, 3 or 7/, 'Run plan':/pause/i,
  Projects:/1\s*\/\s*6/, 'Switch project':/build/i,
  Career:/Bay Area/i, LarkSpline:/interview/i, 'Start a company':/founder/i,
  'Build the MVP':/cofounder/i, 'Run a live trial':/user/i, 'Pay for a pilot':/80/,
  'Pitch your startup':/Copper Skylark Foundry/, AlderPivot:/local/i, BrackenSpoke:/remote/i,
  'Visit as a tourist':/residence/i, 'Plan your move':/240 credits from the US or 500 from abroad/i,
  Inbox:/trust/i, Journal:/history/i
}
export const actions=Object.keys(lessons)
export const costs=['Study','Code','Rest','Network']
