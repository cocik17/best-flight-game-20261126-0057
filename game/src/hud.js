// hud.js — DOM HUD: objectives, score, fuel/damage gauges, flight data,
// target arrow + distance, big centre messages, title/pause/over screens.
import { createInstruments } from './instruments.js';
import { phaseLabel, currentTarget } from './missions.js';
import { CONFIG } from './config.js';

const $ = (id) => document.getElementById(id);

export function createHud() {
  const instruments = createInstruments($('attitude'), $('compass'));
  let messageTimer = null;
  return {
    showMessage(text, ms) {
      const el = $('big-message');
      el.textContent = text;
      el.classList.add('show');
      clearTimeout(messageTimer);
      messageTimer = setTimeout(() => el.classList.remove('show'), ms || 2200);
    },
    setScreen(name) {
      for (const s of ['title', 'pause', 'over']) {
        const el = $('screen-' + s);
        if (el) el.classList.toggle('hidden', s !== name);
      }
      $('hud').classList.toggle('dim', name === 'title');
    },
    showResults(title, lines) {
      const bm = $('big-message');
      if (bm) bm.classList.remove('show');
      $('over-title').textContent = title;
      $('over-lines').innerHTML = lines.map(l => '<div class="over-line"><span>' + l[0] + '</span><b>' + l[1] + '</b></div>').join('');
      this.setScreen('over');
    },
    update(snap) {
      // snap: { flight, game, mission, targetDist, targetBearingDeg }
      const { flight, game, mission } = snap;
      $('objective').textContent = phaseLabel(mission);
      $('rings-left').textContent = mission.phase === 'RINGS' ? ('Rings left: ' + (5 - mission.ringIndex)) : (mission.delivered ? 'Supplies delivered' : 'Rings done');
      $('score').textContent = 'SCORE ' + game.score;
      $('timer').textContent = 'TIME ' + Math.floor(game.time / 60) + ':' + String(Math.floor(game.time % 60)).padStart(2, '0');
      $('fuel-fill').style.width = Math.max(0, game.fuel) + '%';
      $('fuel-text').textContent = 'FUEL ' + Math.round(game.fuel) + '%';
      $('dmg-fill').style.width = Math.max(0, game.damage) + '%';
      $('dmg-text').textContent = 'DAMAGE ' + Math.round(game.damage) + '%';
      $('fuel-fill').classList.toggle('low', game.fuel < 25);
      $('dmg-fill').classList.toggle('high', game.damage > 60);
      const altFt = Math.max(0, Math.round((flight.pos.y - 40) * 3.28084));
      $('alt').textContent = altFt.toLocaleString('en-US');
      $('spd').textContent = Math.round(flight.speed * 1.944);
      $('hdg').textContent = String(Math.round(flight.headingDeg)).padStart(3, '0') + '°';
      $('thr').textContent = Math.round(flight.throttle * 100) + '%';
      $('vs').textContent = (flight.vs >= 0 ? '+' : '') + (flight.vs * 3.28084 * 60 / 100).toFixed(0);
      $('gear').textContent = flight.gearDown ? 'GEAR DOWN' : 'GEAR UP';
      $('gear').classList.toggle('warn', !flight.gearDown && mission.phase === 'LAND');
      // Target arrow: rotate toward bearing relative to heading; distance.
      const rel = ((snap.targetBearingDeg - flight.headingDeg + 540) % 360) - 180;
      $('target-arrow').style.transform = 'rotate(' + rel + 'deg)';
      $('target-dist').textContent = snap.targetDist >= 1000 ? (snap.targetDist / 1000).toFixed(1) + ' km' : Math.round(snap.targetDist) + ' m';
      $('target-name').textContent = snap.targetKind === 'ring' ? 'RING ' + (mission.ringIndex + 1) : snap.targetKind === 'pad' ? 'SUPPLY PAD' : 'RUNWAY';
      instruments.drawAttitude(flight.pitch, flight.roll);
      instruments.drawCompass(flight.headingDeg);
    },
  };
}
