import { portfolio, type Life } from './simulation/life.ts'
import { completedJourney, validCompletedJourney, type CompletedJourney } from './simulation/journeys.ts'

const key='valleybound.journeys.v1'
const limit=20
type Archive={version:1,entries:CompletedJourney[],cleared:string|null}
type StorageAccess=()=>Pick<Storage,'getItem'|'setItem'>

function read(raw:string|null):Archive{
  const empty:Archive={version:1,entries:[],cleared:null}
  if(!raw) return empty
  try {
    const data=JSON.parse(raw)
    if(data?.version!==1||!Array.isArray(data.entries)) return empty
    const seen=new Set<string>()
    const entries=data.entries.filter((entry:unknown):entry is CompletedJourney=>{
      if(!validCompletedJourney(entry)||seen.has(entry.id)) return false
      seen.add(entry.id)
      return true
    }).slice(0,limit)
    return {...empty,entries,cleared:typeof data.cleared==='string'&&data.cleared.length<=64?data.cleared:null}
  } catch { return empty }
}

export function journeyHistory(access:StorageAccess){
  let data=read(null)
  let persistent=true
  function refresh(){
    if(persistent) try { data=read(access().getItem(key)) }
    catch { persistent=false }
  }
  function write(updated:Archive){
    data=updated
    if(persistent) try { access().setItem(key,JSON.stringify(data)) }
    catch { persistent=false }
  }
  return {
    list(){ refresh(); return data.entries },
    persistent:()=>persistent,
    record(state:Life){
      const entry=completedJourney(state,portfolio(state))
      if(!entry) return
      refresh()
      if(data.cleared===entry.id||data.entries.some(row=>row.id===entry.id)) return
      write({...data,entries:[entry,...data.entries].slice(0,limit)})
    },
    clear(active:Life|null){
      refresh()
      // Suppress re-import of the one active slot after an explicit clear.
      const cleared=active?completedJourney(active,portfolio(active))?.id:null
      write({version:1,entries:[],cleared:cleared??null})
    },
  }
}
