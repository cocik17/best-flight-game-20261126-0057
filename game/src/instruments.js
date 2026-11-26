// instruments.js — attitude indicator (artificial horizon) + heading strip,
// both drawn on small canvases in the HUD.
export function createInstruments(attCanvas, compassCanvas) {
  const att = attCanvas.getContext('2d');
  const comp = compassCanvas.getContext('2d');
  const W = attCanvas.width, H = attCanvas.height;

  function drawAttitude(pitch, roll) {
    att.clearRect(0, 0, W, H);
    att.save();
    att.beginPath(); att.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2); att.clip();
    att.translate(W / 2, H / 2);
    att.rotate(-roll);
    const pitchPx = pitch * 90;
    att.translate(0, pitchPx);
    att.fillStyle = '#2f7fd0'; att.fillRect(-W, -H, W * 2, H);       // sky
    att.fillStyle = '#7a5a34'; att.fillRect(-W, 0, W * 2, H);         // ground
    att.fillStyle = '#ffffff'; att.fillRect(-W, -1.5, W * 2, 3);      // horizon
    att.restore();
    // Fixed aircraft symbol.
    att.strokeStyle = '#ffffff'; att.lineWidth = 4;
    att.beginPath(); att.moveTo(W / 2 - 34, H / 2); att.lineTo(W / 2 - 10, H / 2); att.moveTo(W / 2 + 10, H / 2); att.lineTo(W / 2 + 34, H / 2); att.stroke();
    att.beginPath(); att.arc(W / 2, H / 2, 5, 0, Math.PI * 2); att.stroke();
    att.strokeStyle = '#ffffff'; att.lineWidth = 3;
    att.beginPath(); att.arc(W / 2, H / 2, W / 2 - 2, 0, Math.PI * 2); att.stroke();
  }
  function drawCompass(headingDeg) {
    const w = compassCanvas.width, h = compassCanvas.height;
    comp.clearRect(0, 0, w, h);
    comp.fillStyle = 'rgba(8,18,28,0.72)'; comp.fillRect(0, 0, w, h);
    comp.fillStyle = '#ffffff'; comp.font = 'bold 15px sans-serif'; comp.textAlign = 'center';
    const labels = [[0, 'N'], [45, 'NE'], [90, 'E'], [135, 'SE'], [180, 'S'], [225, 'SW'], [270, 'W'], [315, 'NW']];
    for (const [deg, name] of labels) {
      let d = ((deg - headingDeg + 540) % 360) - 180; // -180..180
      const x = w / 2 + d * (w / 360);
      if (x < -20 || x > w + 20) continue;
      comp.fillText(name, x, 22);
      comp.fillRect(x - 1, 28, 2, 8);
    }
    comp.fillStyle = '#ffc21a';
    comp.beginPath(); comp.moveTo(w / 2 - 7, 0); comp.lineTo(w / 2 + 7, 0); comp.lineTo(w / 2, 10); comp.fill();
  }
  return { drawAttitude, drawCompass };
}
