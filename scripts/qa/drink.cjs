// Caffeine Corner with real input: order + pay in the dialog, pick the cup up from the counter, set it down on a table
// by clicking the table, pick it up again, sip via the chip, return it at the bin.
module.exports = async (h) => {
  const { ev, log, tick, snap, page } = h; const { go, advance } = require('./_lib.cjs')(h);
  await ev(() => TrustArcade.start({ sound: false, consent: false })); await tick(2);
  await go('chai'); await advance(.4);
  const D = () => ev(() => TrustArcade.drink());
  await ev(() => document.querySelector('#dlgCaffeine') && TrustArcade.openModalForTest?.('dlgCaffeine'));
  // open the dialog through the menu board (as a click on the 3D menu would)
  await ev(() => { const m = [...document.querySelectorAll('#dlgCaffeine')][0]; window.__op = !!m; });
  await ev(() => window.TrustArcade.openDialog ? TrustArcade.openDialog('dlgCaffeine') : null);
  const opened = await ev(() => !document.getElementById('dlgCaffeine').classList.contains('hidden'));
  if (!opened) { await ev(() => { document.getElementById('dlgCaffeine').classList.remove('hidden'); TrustArcade.S.ui.modal = 'dlgCaffeine'; }); }
  await page.click('#drinkChoices button:nth-child(1)'); await page.click('#payDrink'); await advance(.2);
  log('after pay', JSON.stringify(await D()));
  await page.waitForTimeout(1800); await advance(3.0);
  log('after wait', JSON.stringify(await D()));
  // walk to the counter and click the cup
  const cup = await D(); await ev(at => { TrustArcade.teleport(at[0] - .2, at[2] + 1.2, 0); TrustArcade.lookAt(at[0], at[1] + .07, at[2]); TrustArcade.tick(3, 1 / 30, true); }, cup.at);
  let pt = await ev(at => TrustArcade.project(at[0], at[1] + .07, at[2]), cup.at); log('cup pick', JSON.stringify(await ev(p => TrustArcade.pickAt(p.x, p.y), pt)));
  await page.mouse.click(pt.x, pt.y); await advance(.4); log('after pick up', JSON.stringify(await D()), JSON.stringify(await ev(() => TrustArcade.manip())));
  await snap('drink-1-held');
  // look at a cafe table and click its top
  await ev(() => { TrustArcade.teleport(27.4, 28.6, 0); TrustArcade.lookAt(27.6, .885, 27.5); TrustArcade.tick(3, 1 / 30, true); });
  pt = await ev(() => TrustArcade.project(27.6, .885, 27.5)); await page.mouse.move(pt.x, pt.y); await advance(.2);
  await snap('drink-2-preview');
  await page.mouse.click(pt.x, pt.y); await advance(.4); log('after put down', JSON.stringify(await D()));
  // pick up again
  const c2 = await D(); pt = await ev(at => TrustArcade.project(at[0], at[1] + .07, at[2]), c2.at); await page.mouse.click(pt.x, pt.y); await advance(.4);
  log('after pick up again', JSON.stringify(await D()));
  await page.click('#drinkChips [data-a=sip]'); await advance(1.0); log('after sip', JSON.stringify(await D()));
  // return at the bin
  await ev(() => { TrustArcade.teleport(30.0, 26.0, 0); TrustArcade.lookAt(30.75, .5, 25.05); TrustArcade.tick(3, 1 / 30, true); });
  pt = await ev(() => TrustArcade.project(30.75, .5, 25.05)); await page.mouse.click(pt.x, pt.y); await advance(.4);
  log('after return', JSON.stringify(await D()));
};
