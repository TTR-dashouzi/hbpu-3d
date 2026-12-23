import {$} from './ui'

export function battlePanel(players,actions) {
  let fighters=new Map(),enabled=false,winner=null,down=false,countdown,feedback
  const title=$('pkBanner').querySelector('strong'),detail=$('pkBanner').querySelector('span')
  function clear() {
    clearInterval(countdown);clearTimeout(feedback)
    $('pkHud').hidden=$('pkBanner').hidden=$('pkFlash').hidden=$('pkHit').hidden=true
    document.body.classList.remove('pkActive','pkBlocked')
    enabled=down=false;winner=null
    fighters.clear()
  }
  function display(m,self) {
    const wasDown=down
    if(!m.pk||m.round)clear()
    enabled=m.pk
    winner=m.winner
    fighters=new Map(m.fighters.map(f=>[f.id,f]))
    $('pkToggle').hidden=!self.host
    $('pkToggle').textContent=enabled?'结束 PK':'开启 PK'
    $('pkToggle').setAttribute('aria-pressed',String(enabled))
    $('pkAgain').hidden=!winner||!self.host
    $('pkTitle').textContent=winner?`${winner.name} 获胜`:enabled?'PK 进行中':'奶蛙 PK'
    const mine=fighters.get(self.id)
    for(const [id,peer] of players)peer.health(fighters.get(id))
    if(!enabled)return
    document.body.classList.add('pkActive')
    down=mine.hp===0
    document.body.classList.toggle('pkBlocked',down||!!winner)
    $('pkHud').hidden=false
    $('pkLife').textContent=`${mine.shield?'保护中':'生命'} ${mine.hp}`
    $('pkFill').style.width=mine.hp+'%'
    $('pkFill').style.background=mine.shield?'#76d4ff':mine.hp<=40?'#ff785e':'#46e3ac'
    $('pkPoints').textContent=`${mine.score} / 5 分`
    const victim=m.hits?.find(h=>h.id===self.id)
    if(victim) {
      $('pkFlash').hidden=false
      for(const animation of $('pkFlash').getAnimations())animation.cancel()
      $('pkFlash').animate([{opacity:1},{opacity:0}],{duration:450,fill:'forwards'})
    }
    if(m.attacker===self.id) {
      const kills=m.hits.filter(h=>h.down).length
      $('pkHit').textContent=kills?`击倒 +${kills}`:`命中 −${m.hits.reduce((n,h)=>n+h.loss,0)}`
      $('pkHit').hidden=false
      clearTimeout(feedback)
      feedback=setTimeout(()=>$('pkHit').hidden=true,1050)
    }
    $('pkBanner').hidden=!down&&!winner
    if(!down||winner)clearInterval(countdown)
    if(winner) {
      actions.pauseInput()
      title.textContent=winner.id===self.id?'你赢了！':`${winner.name} 获胜`
      detail.textContent=self.host?'打开联机面板，再来一局或结束 PK':'打开联机面板查看战绩'
    }else if(down&&!wasDown) {
      actions.pauseInput()
      const attacker=players.get(m.attacker)?.player.name||'对手'
      title.textContent=`被 ${attacker} 击倒`
      const until=performance.now()+3000
      const update=()=>detail.textContent=`${Math.max(1,Math.ceil((until-performance.now())/1000))} 秒后复活`
      update();countdown=setInterval(update,250)
    }
    actions.redraw()
  }
  return {clear,display,get active(){return enabled},get blocked(){return down||!!winner},
    get down(){return down},stats:id=>fighters.get(id)}
}
