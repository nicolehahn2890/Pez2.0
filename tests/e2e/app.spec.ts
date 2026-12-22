import { chromium, expect, test, type Locator, type Page } from '@playwright/test';
import { mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

/** Dienstag, 22.12.2026, abends. Die Uhr steht, damit Basketball-Regeln planbar sind. */
const TUESDAY = new Date('2026-12-22T18:00:00');

/** Der Jubel-Banner liegt fuer ein paar Sekunden ueber dem Kopf; steht er im Weg, wird er wie von Hand geschlossen. */
const dismissToast = (page: Page) => page.addLocatorHandler(page.locator('.award-toast'), () => page.locator('.award-toast-close').click(), { noWaitAfter: true });

async function begin(page: Page, days = 4, now = TUESDAY, toast = false) {
  if (!toast) await dismissToast(page);
  await page.clock.setFixedTime(now);
  await page.goto('./');
  if (days !== 4) await page.getByRole('button', { name: `${days} Tage` }).click();
  await page.getByRole('button', { name: "Los geht's" }).click();
  await expect(page.getByRole('heading', { name: 'Diese Woche' })).toBeVisible();
}

const tab = (page: Page, name: string) => page.locator('.tabbar').getByRole('button', { name, exact: true }).click();
/** Zeile eines Tages, auf- oder zugeklappt. */
const dayItem = (page: Page, letter: string) => page.locator('.day-item', { has: page.locator('.day-letter', { hasText: letter }) });
/** Tag aufklappen; ist er schon offen, bleibt er offen. */
const openDay = async (page: Page, letter: string) => {
  await tab(page, 'Plan');
  const row = dayItem(page, letter).locator('.day-row');
  if ((await row.getAttribute('aria-expanded')) !== 'true') await row.click();
  await expect(row).toHaveAttribute('aria-expanded', 'true');
};
const count = (page: Page, letter: string) => dayItem(page, letter).locator('.count-pill');
/** Karte mit der gewaehlten Uebung. */
const card = (page: Page, name: string) => page.locator('.exercise-card', { has: page.getByRole('button', { name: `${name}, Übung wechseln`, exact: true }) });
/** Karten einer Muskelgruppe in der Reihenfolge des Tages. */
const group = (page: Page, name: string) => page.locator('.exercise-card', { has: page.getByRole('heading', { name, exact: true }) });
const pick = (c: Locator) => c.locator('.exercise-pick');
const option = (page: Page, name: string) => page.locator('.picker .picker-option', { has: page.getByText(name, { exact: true }) });

/** Uebung in der n-ten Zeile der Muskelgruppe waehlen. */
async function choose(page: Page, muscle: string, exercise: string, n = 0): Promise<Locator> {
  const c = group(page, muscle).nth(n);
  await pick(c).click();
  await option(page, exercise).click();
  await expect(pick(c)).toHaveText(exercise);
  return c;
}
const SQUAT = 'Kniebeuge (Langhantel)';
const weight = (c: Locator) => c.locator('.field-weight');
const reps = (c: Locator) => c.locator('.field-reps');

async function goToWeek(page: Page, week: number) {
  await tab(page, 'Plan');
  await page.getByRole('button', { name: /^Zyklus \d+, Woche/ }).click();
  await page.getByRole('dialog').getByRole('button', { name: new RegExp(`^Woche ${week}(,|$)`) }).click();
}

async function fillCard(c: Locator, kg: string, values: number[]) {
  if (kg) await weight(c).fill(kg);
  for (const [i, v] of values.entries()) await reps(c).nth(i).fill(`${v}`);
}

/** In leeren Zeilen des offenen Tages die oberste Uebung waehlen, dann alle Kraftfelder ausfuellen. */
async function fillDay(page: Page, kg: string, value: string) {
  const empty = page.locator('.exercise-card:not(.optional) .exercise-pick.empty');
  for (let left = await empty.count(); left > 0; left--) {
    await empty.first().click();
    await page.locator('.picker .picker-option').first().click();
    await expect(empty).toHaveCount(left - 1);
  }
  for (const field of await page.locator('.exercise-card:not(.optional) .field-weight').all()) await field.fill(kg);
  for (const field of await page.locator('.exercise-card:not(.optional) .field-reps').all()) await field.fill(value);
}

const eintragen = (page: Page) => page.locator('.game-card').getByRole('button', { name: 'Eintragen' }).click();
const tapGameDay = (page: Page, name: RegExp) => page.getByRole('dialog', { name: 'Basketball' }).getByRole('button', { name }).click();
const close = (page: Page) => page.getByRole('dialog').getByRole('button', { name: 'Schließen' }).click();

async function noOverflow(page: Page) {
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(0);
}

async function importBackup(page: Page, patch: object) {
  await tab(page, 'Mehr');
  const backup = {
    app: 'pez',
    schema: 1,
    date: '2026-12-20',
    profile: { days: 4, equipment: ['barbell', 'dumbbell', 'cable', 'machine', 'bodyweight', 'pullup_bar'], increments: {}, createdAt: '2026-12-01' },
    entries: [],
    weeks: [],
    notes: [],
    custom: [],
    jumps: [],
    games: [],
    rim: [],
    ...patch,
  };
  await page.getByLabel('Backup-Text einfügen').fill(JSON.stringify(backup));
  await page.getByRole('button', { name: 'Backup einspielen' }).click();
  await page.getByRole('dialog', { name: 'Backup einspielen?' }).getByRole('button', { name: 'Backup einspielen' }).click();
  await expect(page.getByText('Backup eingespielt.')).toBeVisible();
}

for (const days of [3, 4, 5]) {
  test(`${days} Tage: alle Seiten ohne waagerechte Scrollleiste, Bedienelemente haben Namen`, async ({ page }) => {
    const errors: string[] = [];
    page.on('pageerror', (e) => errors.push(e.message));
    page.on('console', (m) => m.type() === 'error' && errors.push(m.text()));
    await begin(page, days);
    await expect(page.locator('.wordmark')).toHaveText('Pez');
    await expect(page.locator('.day-row')).toHaveCount(days);
    await expect(page.getByRole('heading', { name: /^Tag A: Sprung/ })).toBeVisible();

    const check = async (screen: string) => {
      await noOverflow(page);
      const unnamed = await page.evaluate(() =>
        [...document.querySelectorAll('button, input, textarea, summary')]
          .filter((el) => !(el.getAttribute('aria-label') || el.textContent?.trim() || (el.id && document.querySelector(`label[for="${el.id}"]`)) || el.closest('label')))
          .map((el) => el.outerHTML.slice(0, 80)),
      );
      expect(unnamed, screen).toEqual([]);
      const cut = await page.evaluate(() => [...document.querySelectorAll('button, .pill, h1, h2, h3, h4, h5')].filter((el) => el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).display !== 'inline').map((el) => el.textContent));
      expect(cut, `${screen}: abgeschnitten`).toEqual([]);
      // Mit schwitzigen Haenden im Studio: jede Tippflaeche mindestens 44 px hoch
      const small = await page.evaluate(() =>
        [...document.querySelectorAll('button, summary, input, textarea')]
          .map((el) => ({ el, box: el.getBoundingClientRect() }))
          .filter(({ box }) => box.height > 0 && box.height < 43.5)
          .map(({ el, box }) => `${el.textContent || el.getAttribute('aria-label')}: ${box.height}`),
      );
      expect(small, `${screen}: Tippflaeche zu klein`).toEqual([]);
      const unreadable = await page.evaluate(() =>
        [...document.querySelectorAll('.count-pill')].filter((el) => getComputedStyle(el).color === getComputedStyle(el).backgroundColor).map((el) => el.textContent),
      );
      expect(unreadable, `${screen}: Schrift wie Hintergrund`).toEqual([]);
    };
    await check('Start');
    for (const letter of 'ABCDE'.slice(0, days)) {
      await openDay(page, letter);
      await expect(page.locator('.exercise-pick.empty')).toHaveCount(7);
      await check(`Tag ${letter}, leer`);
      await pick(page.locator('.exercise-card').first()).click();
      await check(`Auswahl Tag ${letter}`);
      await page.locator('.picker .picker-option').first().click();
      await page.locator('.exercise-more').first().click();
      await check(`Tag ${letter}`);
      await page.getByRole('button', { name: `Tag ${letter} zuklappen` }).click();
      await expect(page.locator('.day-panel')).toHaveCount(0);
      await expect(dayItem(page, letter)).toBeInViewport();
    }
    for (const name of ['Sprung', 'Verlauf', 'Mehr']) {
      await tab(page, name);
      await check(name);
    }
    await tab(page, 'Verlauf');
    await page.getByRole('button', { name: 'Erfolge', exact: true }).click();
    await page.getByText('So gibt es Punkte').click();
    await check('Erfolge');
    expect(errors).toEqual([]);
  });
}

test('Training: Werte bleiben nach Neuladen, Woche 2 schlaegt mehr Gewicht vor und bewertet', async ({ page }) => {
  await begin(page);
  await page.getByRole('button', { name: 'Training starten' }).click();
  const squat = await choose(page, 'Beine', SQUAT);
  await expect(squat).toContainText('4 Sätze, 4\u20136 Wdh.');
  await fillCard(squat, '100', [6, 6, 5, 3]);
  await expect(reps(squat).nth(0)).toHaveClass(/rep-top/);
  await expect(reps(squat).nth(2)).toHaveClass(/rep-in/);
  await expect(reps(squat).nth(3)).toHaveClass(/rep-below/);
  await expect(squat.locator('.done-dot')).toBeVisible();

  await page.reload();
  await expect(weight(squat)).toHaveValue('100');
  await expect(reps(squat).nth(3)).toHaveValue('3');

  await goToWeek(page, 2);
  await openDay(page, 'A');
  await expect(squat).toContainText('zuletzt 100 kg');
  await expect(squat.getByText('Gewicht steigern')).toBeVisible();
  await expect(squat).toContainText('Heute 102,5 kg');
  await expect(weight(squat)).toHaveAttribute('placeholder', '102,5');
  // "kg" steht im Feld, bei einer Spanne fehlt der Platz
  await expect(squat.locator('.weight-unit')).toHaveText('kg');
  await weight(squat).fill('100-105');
  await expect(squat.locator('.weight-unit')).toHaveCount(0);
  await weight(squat).fill('');
  await expect(reps(squat).nth(0)).toHaveAttribute('placeholder', '6');
  await fillCard(squat, '102,5', [6]);
  await expect(squat.getByText('Mehr Gewicht')).toBeVisible();
  await expect(squat.getByText('Gewicht steigern')).toHaveCount(0);
  await fillCard(squat, '90', []);
  await expect(squat.getByText('Weniger', { exact: true })).toBeVisible();
  await fillCard(squat, '100', [5]);
  await fillCard(squat, '102,5', [5]);

  await tab(page, 'Verlauf');
  const trend = page.locator('.progress-card', { hasText: SQUAT });
  await expect(trend.getByText('+2,5 kg')).toBeVisible();
  await expect(trend.locator('.bar-fill')).toHaveCount(2);
  await expect(trend).toContainText('von 100 auf 102,5 kg');
  await expect(page.getByText('Woche 2: 1 von 1 Übungen gesteigert')).toBeVisible();
  await tab(page, 'Sprung');
  await expect(page.locator('.strength-card')).toContainText('+2,5 kg seit Woche 1');
});

test('Klimmzug: Zusatzgewicht freiwillig, ohne Zusatz zaehlen die Wiederholungen', async ({ page }) => {
  await begin(page);
  await openDay(page, 'B');
  const pullUp = await choose(page, 'Latissimus', 'Klimmzug');
  await expect(weight(pullUp)).toHaveAttribute('aria-label', 'Zusatzgewicht in kg');
  await fillCard(pullUp, '', [8, 8, 7, 6]);
  await expect(pullUp.locator('.done-dot')).toBeVisible();
  await goToWeek(page, 2);
  await openDay(page, 'B');
  await expect(pullUp).toContainText('zuletzt ohne Zusatzgewicht');
  await fillCard(pullUp, '', [9, 9, 8, 7]);
  await expect(pullUp.getByText('Mehr Wdh.')).toBeVisible();
});

test('Nur Muskelgruppen: Keine Uebung ist vorgegeben, die Wahl bleibt gespeichert und gilt weiter', async ({ page }) => {
  await begin(page);
  await expect(page.locator('.next-meta')).toHaveText(/^Sprungteil und 7 Kraftübungen, ca\. \d+ Min\.$/);
  await openDay(page, 'B');
  await expect(page.locator('.exercise-group')).toHaveText(['Latissimus', 'Obere Brust', 'Oberer Rücken', 'Seitliche Schulter', 'Hintere Schulter', 'Bizeps', 'Bauch']);
  await expect(pick(page.locator('.exercise-card'))).toHaveText(Array(7).fill('Übung wählen'));
  await expect(page.locator('.field-weight, .field-reps, .exercise-foot')).toHaveCount(0);
  const rear = group(page, 'Hintere Schulter');
  await expect(rear).toContainText('4 Sätze, 12\u201315 Wdh.');

  // Passendes und Empfohlenes steht oben, der Rest der Muskelgruppe darunter
  await pick(rear).click();
  await expect(rear.locator('.picker-group')).toHaveText(['Passt hier am besten: hintere Schulter', 'Weitere']);
  await expect(rear.locator('.picker-option').first().getByRole('img', { name: 'Empfohlen' })).toBeVisible();
  await expect(rear.getByRole('button', { name: 'Übung entfernen' })).toHaveCount(0);
  await option(page, 'Face Pull').click();
  await expect(page.locator('.exercise-pick.empty')).toHaveCount(6);
  await page.reload();
  const pull = card(page, 'Face Pull');
  await expect(reps(pull)).toHaveCount(4);
  await fillCard(pull, '20', [15, 15, 15, 15]);
  await expect(count(page, 'B')).toHaveText('1/7');

  await goToWeek(page, 2);
  await openDay(page, 'B');
  await expect(pull).toContainText('zuletzt 20 kg');
  await expect(page.locator('.exercise-pick.empty')).toHaveCount(6);
  await goToWeek(page, 1);
  await openDay(page, 'B');
  await pick(pull).click();
  await page.getByRole('button', { name: 'Übung entfernen' }).click();
  await expect(page.locator('.exercise-pick.empty')).toHaveCount(7);
  await expect(count(page, 'B')).toHaveText('0/7');
});

test('Aufklappen wie in Peach: Tage und Uebungsauswahl oeffnen auf derselben Seite, immer nur eins', async ({ page }) => {
  await begin(page);
  const row = (letter: string) => dayItem(page, letter).locator('.day-row');
  await expect(page.locator('.day-panel')).toHaveCount(0);
  await page.getByRole('button', { name: 'Training starten' }).click();
  await expect(row('A')).toHaveAttribute('aria-expanded', 'true');
  await expect(row('A')).toBeInViewport();
  await expect(dayItem(page, 'A').locator('.exercise-card')).toHaveCount(7);
  // Die Seite ist dieselbe: naechstes Training und die anderen Tage stehen noch da
  await expect(page.locator('.next-day')).toHaveCount(1);
  await expect(page.locator('.day-row')).toHaveCount(4);

  // Ein anderer Tag klappt den ersten zu und steht unter dem Kopf im Bild
  await row('D').click();
  await expect(page.locator('.day-panel')).toHaveCount(1);
  await expect(row('A')).toHaveAttribute('aria-expanded', 'false');
  const head = await page.locator('.app-head').boundingBox();
  const top = async () => (await row('D').boundingBox())?.y ?? -1;
  expect(await top()).toBeGreaterThanOrEqual((head?.y ?? 0) + (head?.height ?? 0));
  expect(await top()).toBeLessThan(500);

  // Auswahl in der Karte, kein Fenster; eine zweite Auswahl schliesst die erste
  const cards = dayItem(page, 'D').locator('.exercise-card');
  await pick(cards.nth(1)).click();
  await expect(cards.nth(1).locator('.picker')).toBeInViewport({ ratio: 1 });
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await pick(cards.nth(2)).click();
  await expect(page.locator('.picker')).toHaveCount(1);
  await expect(cards.nth(2).locator('.picker')).toBeInViewport({ ratio: 1 });
  await expect(pick(cards.nth(2))).toBeInViewport({ ratio: 1 });
  await page.keyboard.press('Escape');
  await expect(page.locator('.picker')).toHaveCount(0);
  await expect(pick(cards.nth(2))).toBeFocused();
  await pick(cards.nth(2)).click();
  await pick(cards.nth(2)).click();
  await expect(page.locator('.picker')).toHaveCount(0);

  // Anderer Reiter und zurueck: Der Tag bleibt offen; Antippen der Zeile klappt ihn zu
  await tab(page, 'Verlauf');
  await tab(page, 'Plan');
  await expect(row('D')).toHaveAttribute('aria-expanded', 'true');
  await expect(row('D')).toBeInViewport();
  await row('D').click();
  await expect(page.locator('.day-panel')).toHaveCount(0);
});

test('Erfolge: Abzeichen wird einmal gefeiert, Punkte und Rang stehen auf der Startseite und im Verlauf', async ({ page }) => {
  await begin(page, 4, TUESDAY, true);
  const strip = page.locator('.rank-ring');
  await expect(strip).toHaveAttribute('aria-label', 'Rang Hering, 0 Punkte, Erfolge ansehen');
  const toast = page.locator('.award-toast');
  await openDay(page, 'A');
  const squat = await choose(page, 'Beine', SQUAT);
  await fillCard(squat, '100', [6, 6, 5]);
  await page.waitForTimeout(1500);
  await expect(toast).toHaveCount(0);

  // Mit dem letzten Satz ist die Uebung fertig: Banner ueber dem Kopf, die Felder bleiben frei
  await reps(squat).nth(3).fill('5');
  await expect(toast).toContainText('Neues Abzeichen');
  await expect(toast).toContainText('Zwei Scheiben je Seite');
  await noOverflow(page);
  await expect(strip).toHaveAttribute('aria-label', /^Rang Hering, 10 Punkte/);
  await toast.getByRole('button', { name: /Neues Abzeichen/ }).click();
  await expect(toast).toHaveCount(0);

  await expect(page.locator('.rank-name')).toHaveText('Hering');
  await expect(page.getByText('Noch 390 Punkte bis Forelle')).toBeVisible();
  const plates = page.locator('.badge-tile', { has: page.getByRole('heading', { name: 'Scheiben', exact: true }) });
  await expect(plates.getByRole('img', { name: 'Stufe 2 von 5' })).toBeVisible();
  await expect(plates).toContainText('100 von 140');
  await expect(page.locator('.next-goal')).toHaveCount(3);
  await noOverflow(page);

  // Nach dem Neuladen bleibt die Ansicht, gefeiert wird nicht noch einmal
  await page.reload();
  await expect(page.locator('.rank-name')).toHaveText('Hering');
  await page.waitForTimeout(1500);
  await expect(toast).toHaveCount(0);

  // Mehreres auf einmal steht in einem Banner; der Korb zaehlt mit
  await tab(page, 'Sprung');
  await page.getByRole('button', { name: 'Ring berühren' }).click();
  await expect(toast).toContainText('Am Korb: Ring berühren');
  await toast.getByRole('button', { name: 'Schließen' }).click();
  await expect(toast).toHaveCount(0);
  await page.getByRole('button', { name: 'Pez, zur Startseite' }).click();
  await strip.click();
  await expect(page.locator('.rank-name')).toBeVisible();
  await page.getByRole('button', { name: 'Übungen', exact: true }).click();
  await expect(page.locator('.progress-card')).toHaveCount(1);
});

test('Uebung wechseln: Woche 1 direkt, ab Woche 2 Rueckfrage; eigene Uebung; keine Hip Thrusts', async ({ page }) => {
  await begin(page);
  await openDay(page, 'A');
  const first = page.locator('.exercise-card').first();
  await pick(first).click();
  await first.getByLabel('Suchen').fill('thrust');
  await expect(first.getByText('Keine Treffer')).toBeVisible();
  await first.getByLabel('Suchen').fill('front');
  await option(page, 'Frontkniebeuge (Langhantel)').click();
  await expect(pick(first)).toHaveText('Frontkniebeuge (Langhantel)');
  await expect(pick(first)).toBeFocused();
  await fillCard(first, '80', [6, 6, 6, 6]);

  await goToWeek(page, 2);
  await openDay(page, 'A');
  await expect(pick(first)).toHaveText('Frontkniebeuge (Langhantel)');
  await pick(first).click();
  await first.getByText('Eigene Übung anlegen').click();
  await first.getByLabel('Name der Übung').fill('Schlitten schieben');
  await page.getByRole('button', { name: 'Anlegen', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Übung wechseln' })).toContainText('Schlitten schieben statt Frontkniebeuge (Langhantel)');
  await page.getByRole('button', { name: 'Nur diese Woche' }).click();
  await expect(pick(first)).toHaveText('Schlitten schieben');
  await expect(first.getByText('nur diese Woche')).toBeVisible();
  await fillCard(first, '60', [6, 6, 6, 6]);

  await goToWeek(page, 3);
  await openDay(page, 'A');
  await expect(pick(first)).toHaveText('Frontkniebeuge (Langhantel)');
  await pick(first).click();
  await option(page, SQUAT).click();
  await page.getByRole('button', { name: 'Ab jetzt' }).click();
  await fillCard(first, '100', [6, 6, 6, 6]);
  await goToWeek(page, 4);
  await openDay(page, 'A');
  await expect(pick(first)).toHaveText(SQUAT);
  await tab(page, 'Mehr');
  await expect(page.locator('.custom-list')).toContainText('Schlitten schieben');
});

test('Uebungen vorab waehlen legt den Sprungteil nicht fest: Basketball am Abend zaehlt noch', async ({ page }) => {
  await begin(page);
  await openDay(page, 'A');
  await choose(page, 'Beine', SQUAT);
  await tab(page, 'Plan');
  await eintragen(page);
  await tapGameDay(page, /^Dienstag, 22/);
  await close(page);
  await page.clock.setFixedTime(new Date('2026-12-23T09:00:00'));
  await page.reload();
  await openDay(page, 'A');
  await expect(card(page, SQUAT)).toHaveCount(1);
  await expect(page.locator('.jump-card').getByText('Basketball gestern')).toBeVisible();
  await expect(page.locator('.jump-line')).toHaveText(/^Heute \d+ statt \d+ Sprünge\./);
});

test('Saetze: hinzufuegen und entfernen, entfernte Werte sind weg; Notiz und Einstellung bleiben je Uebung', async ({ page }) => {
  await begin(page);
  await openDay(page, 'A');
  const squat = await choose(page, 'Beine', SQUAT);
  await squat.locator('.exercise-more').click();
  await squat.getByRole('button', { name: 'Satz hinzufügen' }).click();
  await expect(reps(squat)).toHaveCount(5);
  await reps(squat).nth(4).fill('4');
  await noOverflow(page);
  await squat.getByRole('button', { name: 'Satz entfernen' }).click();
  await squat.getByRole('button', { name: 'Satz hinzufügen' }).click();
  await expect(reps(squat).nth(4)).toHaveValue('');
  await squat.getByLabel('Einstellung am Gerät').fill('Haken auf 12');
  await goToWeek(page, 5);
  await openDay(page, 'A');
  await squat.locator('.exercise-more').click();
  await expect(squat.getByLabel('Einstellung am Gerät')).toHaveValue('Haken auf 12');
});

test('Sprungteil: voller Umfang, Saetze abhaken, fertig melden, Sprung-Seite zaehlt mit', async ({ page }) => {
  await begin(page);
  await openDay(page, 'A');
  const jump = page.locator('.jump-card');
  await expect(jump.locator('.pill-ball')).toHaveCount(0);
  const full = await jump.locator('.jump-circle').count();
  expect(full).toBeGreaterThan(4);
  await jump.locator('.jump-circle').nth(1).click();
  await expect(jump.locator('.jump-circle[aria-pressed="true"]')).toHaveCount(2);
  await jump.locator('.jump-circle').nth(1).click();
  await expect(jump.locator('.jump-circle[aria-pressed="true"]')).toHaveCount(1);
  await jump.getByRole('button', { name: /Box Jump/ }).first().click();
  await expect(jump.locator('.tip-text')).toBeVisible();
  await jump.getByRole('button', { name: 'Fertig für heute' }).click();
  await expect(jump.getByText('Sprungteil fertig.')).toBeVisible();
  await page.reload();
  await expect(jump.getByText('Sprungteil fertig.')).toBeVisible();
  await expect(count(page, 'A')).toHaveText('0/7');

  await tab(page, 'Sprung');
  await expect(page.locator('.phase-count')).toHaveText('1 von 8 Sprungeinheiten geschafft');
  await expect(page.getByRole('heading', { name: 'Grundlage' })).toBeVisible();
  await page.getByRole('button', { name: 'Ring berühren' }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Ring berühren' })).toHaveAttribute('aria-pressed', 'true');
  await expect(page.getByText(/\bcm\b/)).toHaveCount(0);
});

test('Antippen und sofort schliessen: Werte bleiben, auch wenn die Datenbank gerade besetzt ist', async ({ page, context }) => {
  await begin(page);
  await openDay(page, 'A');
  const squat = await choose(page, 'Beine', SQUAT);
  const other = await context.newPage();
  await other.goto('./favicon.png');
  /** Eine zweite Seite haelt die Datenbank besetzt, damit das Speichern beim Neuladen sicher noch laeuft. */
  const holdDatabase = () =>
    other.evaluate(
      () =>
        new Promise<void>((ready) => {
          const request = indexedDB.open('pez');
          request.onsuccess = () => {
            const rows = request.result.transaction(['rim', 'entries'], 'readwrite').objectStore('rim');
            const start = performance.now();
            const loop = () => {
              rows.get('x').onsuccess = () => {
                if (performance.now() - start < 400) loop();
                else request.result.close();
              };
            };
            loop();
            ready();
          };
        }),
    );
  await holdDatabase();
  await weight(squat).fill('102,5');
  await page.reload();
  await expect(weight(squat)).toHaveValue('102,5');

  await tab(page, 'Sprung');
  const ring = page.getByRole('button', { name: 'Ring berühren' });
  for (const pressed of ['true', 'false']) {
    await holdDatabase();
    await ring.click();
    await page.reload();
    await expect(ring).toHaveAttribute('aria-pressed', pressed);
  }
  await expect.poll(() => page.evaluate(() => localStorage.getItem('pez_pending'))).toBeNull();

  // Auch Textfelder speichern beim Tippen: Neu geladen wird, ohne sie vorher zu verlassen
  await openDay(page, 'A');
  await squat.locator('.exercise-more').click();
  await squat.getByLabel('Notiz').fill('Schuhe an');
  await page.reload();
  await squat.locator('.exercise-more').click();
  await expect(squat.getByLabel('Notiz')).toHaveValue('Schuhe an');
  await tab(page, 'Mehr');
  const step = page.getByLabel('Kurzhanteln', { exact: true });
  await step.pressSequentially('1,25');
  await expect(step).toHaveValue('1,25');
  await page.reload();
  await expect(step).toHaveValue('1,25');
});

test('Basketball gestern halbiert den Sprungteil, Uebersteuern geht hin und zurueck', async ({ page }) => {
  await begin(page);
  await openDay(page, 'A');
  const jump = page.locator('.jump-card');
  const full = await jump.locator('.jump-circle').count();
  await tab(page, 'Plan');
  await eintragen(page);
  await tapGameDay(page, /^Montag, 21/);
  await close(page);
  await expect(page.locator('.game-card')).toContainText('1-mal in 7 Tagen');
  await openDay(page, 'A');
  await expect(jump.getByText('Basketball gestern')).toBeVisible();
  await expect(jump.locator('.jump-line')).toHaveText(/^Heute \d+ statt \d+ Sprünge\./);
  const half = await jump.locator('.jump-circle').count();
  expect(half).toBeLessThan(full);
  await jump.getByRole('button', { name: 'Doch voller Umfang' }).click();
  await expect(jump.locator('.jump-circle')).toHaveCount(full);
  await jump.getByRole('button', { name: 'Doch halber Umfang' }).click();
  await expect(jump.locator('.jump-circle')).toHaveCount(half);
});

test('Zweimal Basketball in 7 Tagen: Der zweite Sprungteil entfaellt, laesst sich aber doch machen', async ({ page }) => {
  await begin(page);
  await eintragen(page);
  await tapGameDay(page, /^Freitag, 18/);
  await tapGameDay(page, /^Sonntag, 20/);
  await expect(page.getByRole('dialog').getByRole('button', { name: /^Sonntag, 20/ })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await openDay(page, 'C');
  const jump = page.locator('.jump-card');
  await expect(jump).toContainText('Der zweite Sprungteil der Woche entfällt');
  await expect(jump.getByText('2x Basketball')).toBeVisible();
  await expect(jump.locator('.jump-circle')).toHaveCount(0);
  await jump.getByRole('button', { name: 'Trotzdem springen' }).click();
  expect(await jump.locator('.jump-circle').count()).toBeGreaterThan(0);
  await jump.getByRole('button', { name: 'Doch weglassen' }).click();
  await expect(jump.locator('.jump-circle')).toHaveCount(0);
  await tab(page, 'Sprung');
  await expect(page.locator('.phase-count')).toHaveText('0 von 8 Sprungeinheiten geschafft, 1 durch Basketball ersetzt');
});

test('Basketball morgen: Oberkoerper zuerst; danach fragt die App, ob gespielt wurde', async ({ page }) => {
  await begin(page);
  await eintragen(page);
  await tapGameDay(page, /^Mittwoch, 23/);
  await close(page);
  await expect(page.locator('.game-card')).toContainText('Geplant: Mittwoch');
  await expect(page.locator('.next-day')).toContainText('Tag B');
  await expect(page.getByText('Oberkörper zuerst, weil morgen Basketball ansteht.')).toBeVisible();

  await page.clock.setFixedTime(new Date('2026-12-24T09:00:00'));
  await page.reload();
  await expect(page.locator('.game-card')).toContainText('Am Mittwoch gespielt?');
  await expect(page.locator('.next-day')).toContainText('Tag A');
  await page.locator('.game-card').getByRole('button', { name: 'Ja' }).click();
  await expect(page.locator('.game-card')).toContainText('1-mal in 7 Tagen');
  await openDay(page, 'A');
  await expect(page.locator('.jump-card').getByText('Basketball gestern')).toBeVisible();
});

test('Kurzfassung: hoechstens 45 Minuten, der Rest ist freiwillig; Training geschafft', async ({ page }) => {
  await begin(page);
  await openDay(page, 'B');
  const total = await page.locator('.exercise-card').count();
  await page.getByRole('button', { name: 'Kurz, bis 45 Min.' }).click();
  await expect(page.getByRole('heading', { name: 'Heute freiwillig' })).toBeVisible();
  const minutes = await page.locator('.day-time .muted').innerText();
  expect(Number(/\d+/.exec(minutes)?.[0])).toBeLessThanOrEqual(45);
  await expect(page.locator('.exercise-card')).toHaveCount(total);
  await fillDay(page, '20', '10');
  await expect(page.locator('.day-panel .fish-moment')).toContainText('Das sind 30 Punkte.');
  await expect(page.getByRole('heading', { name: 'Training geschafft' })).toBeVisible();
  await page.getByRole('button', { name: 'Normal' }).click();
  await expect(page.getByRole('heading', { name: 'Training geschafft' })).toHaveCount(0);
});

test('Woche umstellen: fragt nach, wenn Werte wegfallen; Zurueckstellen bringt sie wieder', async ({ page }) => {
  await begin(page);
  await openDay(page, 'D');
  const press = await choose(page, 'Trizeps', 'Trizepsdrücken am Seil');
  await fillCard(press, '70', [12, 12]);
  await tab(page, 'Plan');
  const setDays = async (days: number) => {
    await page.getByRole('button', { name: /^Trainingstage in dieser Woche/ }).click();
    await page.getByRole('dialog').getByRole('button', { name: `${days} Tage` }).click();
  };
  await setDays(3);
  await expect(page.getByRole('dialog', { name: 'Woche 1 auf 3 Tage umstellen?' })).toBeVisible();
  await page.getByRole('button', { name: 'Abbrechen' }).click();
  await expect(page.locator('.day-row')).toHaveCount(4);
  await setDays(3);
  await page.getByRole('button', { name: 'Umstellen' }).click();
  await expect(page.locator('.day-row')).toHaveCount(3);
  await goToWeek(page, 2);
  await expect(page.locator('.day-row')).toHaveCount(3);
  await goToWeek(page, 1);
  await setDays(4);
  await openDay(page, 'D');
  await expect(weight(press)).toHaveValue('70');

  // Unter "Mehr" gilt der Wechsel dann erst ab der naechsten Woche
  await tab(page, 'Mehr');
  await page.getByRole('group', { name: 'Trainingstage pro Woche' }).getByRole('button', { name: '3 Tage' }).click();
  await expect(page.getByText(/^Gilt ab nächster Woche/)).toBeVisible();
  await tab(page, 'Plan');
  await expect(page.locator('.day-row')).toHaveCount(4);
  await goToWeek(page, 2);
  await expect(page.locator('.day-row')).toHaveCount(3);
});

test('Ausstattung: Ohne Langhantel rutschen ihre Uebungen nach unten; eigene Schrittweite gilt', async ({ page }) => {
  await begin(page);
  await tab(page, 'Mehr');
  await page.getByLabel('Kurzhanteln').last().fill('1');
  await page.getByRole('checkbox', { name: 'Langhantel und SZ-Stange' }).click();
  await openDay(page, 'A');
  await pick(group(page, 'Beine').first()).click();
  await expect(page.locator('.picker').getByRole('button', { name: /^Kniebeuge \(Langhantel\)/ })).toContainText('nicht in deinem Studio');
  await expect(page.locator('.picker-option').first()).not.toContainText('nicht in deinem Studio');
  await openDay(page, 'B');
  const raise = await choose(page, 'Seitliche Schulter', 'Seitheben (Kurzhantel)');
  await fillCard(raise, '12', [15, 15, 15, 15]);
  await goToWeek(page, 2);
  await openDay(page, 'B');
  await expect(raise).toContainText('Heute 13 kg');
});

test('Woche geschafft, Zyklus-Ende und Start von Zyklus 2', async ({ page }) => {
  test.slow();
  await begin(page, 3);
  await goToWeek(page, 12);
  await expect(page.getByText(/^Letzte Woche in Zyklus 1/)).toBeVisible();
  for (const letter of 'ABC') {
    await openDay(page, letter);
    const finish = page.getByRole('button', { name: 'Fertig für heute' });
    if (await finish.count()) await finish.click();
    await fillDay(page, '50', '8');
    await expect(page.getByRole('heading', { name: 'Training geschafft' })).toBeVisible();
  }
  await tab(page, 'Plan');
  await expect(page.getByRole('heading', { name: 'Woche 12 geschafft' })).toBeVisible();
  await page.getByRole('button', { name: 'Zyklus 2 starten' }).click();
  await expect(page.getByRole('button', { name: /^Zyklus 2, Woche 1 von 12/ })).toBeVisible();
  await expect(page.getByText('Zyklus 2 beginnt: Nimm 5 bis 10 % weniger Gewicht als zuletzt und steigere dich wieder.')).toBeVisible();
  await openDay(page, 'A');
  await expect(card(page, SQUAT)).toContainText('zuletzt 50 kg');
  await expect(page.locator('.exercise-pick.empty')).toHaveCount(0);
});

test('Pausentimer laeuft ueber die Uhrzeit weiter und meldet das Ende', async ({ page }) => {
  await page.clock.install({ time: TUESDAY });
  await page.goto('./');
  await page.getByRole('button', { name: "Los geht's" }).click();
  await page.getByRole('button', { name: 'Training starten' }).click();
  await expect(page.getByRole('timer')).toHaveCount(0);
  await (await choose(page, 'Beine', SQUAT)).getByRole('button', { name: 'Pause 3:00' }).click();
  await expect(page.getByRole('timer')).toContainText('Pause');
  await page.clock.fastForward(170_000);
  await page.getByRole('timer').getByRole('button', { name: '+30 Sek.' }).click();
  await expect(page.getByRole('timer')).toContainText('Pause 0:');
  await page.clock.fastForward(41_000);
  await expect(page.getByRole('timer')).toContainText('Pause zu Ende');
  await page.getByRole('button', { name: 'Beenden' }).click();
  await expect(page.getByRole('timer')).toHaveCount(0);
});

test('Backup: falscher Text wird abgelehnt, Einspielen ersetzt alles, alter Stand ist wiederherstellbar', async ({ page }) => {
  await begin(page);
  await openDay(page, 'A');
  await fillCard(await choose(page, 'Beine', SQUAT), '100', [6]);
  await tab(page, 'Mehr');
  const download = page.waitForEvent('download');
  await page.getByRole('button', { name: 'Als Datei sichern' }).click();
  expect((await download).suggestedFilename()).toBe('pez-backup-2026-12-22.json');
  await page.getByLabel('Backup-Text einfügen').fill('kein backup');
  await page.getByRole('button', { name: 'Backup einspielen' }).click();
  await expect(page.getByText('Das ist kein vollständiger Backup-Text.')).toBeVisible();

  await importBackup(page, { rim: [{ id: 'dunk', cycle: 1, week: 1 }] });
  await openDay(page, 'A');
  await expect(page.locator('.exercise-pick.empty')).toHaveCount(7);
  await tab(page, 'Sprung');
  await expect(page.getByRole('button', { name: 'Dunk' })).toHaveAttribute('aria-pressed', 'true');

  await tab(page, 'Mehr');
  await page.getByRole('button', { name: 'Wiederherstellen' }).click();
  await page.getByRole('dialog').getByRole('button', { name: 'Wiederherstellen' }).click();
  await openDay(page, 'A');
  await expect(weight(card(page, SQUAT))).toHaveValue('100');
});

test('Wortmarke fuehrt zurueck zum Start; Reiter und offener Tag bleiben nach Neuladen', async ({ page }) => {
  await begin(page);
  for (const name of ['Sprung', 'Verlauf', 'Mehr']) {
    await tab(page, name);
    await page.reload();
    await expect(page.locator('.tab[aria-current="page"]')).toHaveText(name);
    await page.getByRole('button', { name: 'Pez, zur Startseite' }).click();
    await expect(page.getByRole('button', { name: 'Training starten' })).toBeVisible();
  }
  await openDay(page, 'C');
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Sprung, Beine & Rücken' })).toBeVisible();
});

test('Manifest ist erreichbar und standalone', async ({ page, request }) => {
  await page.goto('./');
  const href = await page.locator('link[rel="manifest"]').getAttribute('href');
  const res = await request.get(new URL(href ?? '', page.url()).toString());
  expect(res.ok()).toBe(true);
  expect(await res.json()).toMatchObject({ display: 'standalone', name: 'Pez' });
});

test('Chrome haelt die App fuer installierbar', async ({ baseURL }) => {
  // Eigenes Profil statt Inkognito-Kontext, sonst meldet Chrome immer "in-incognito"
  const context = await chromium.launchPersistentContext(mkdtempSync(join(tmpdir(), 'pez-')), test.info().project.use.launchOptions);
  const page = await context.newPage();
  await page.goto(baseURL ?? '');
  const cdp = await context.newCDPSession(page);
  await expect.poll(async () => (await cdp.send('Page.getInstallabilityErrors')).installabilityErrors, { timeout: 10_000 }).toEqual([]);
  await context.close();
});

test('startet offline, sobald der Service Worker aktiv ist', async ({ page, context }) => {
  await page.goto('./');
  await page.evaluate(async () => {
    await navigator.serviceWorker.ready;
  });
  // erst nach einem Neuladen kontrolliert der Service Worker die Seite
  await page.reload();
  await expect.poll(() => page.evaluate(() => !!navigator.serviceWorker.controller)).toBe(true);
  await context.setOffline(true);
  await page.reload();
  await expect(page.getByRole('heading', { name: 'Höher springen, breiter werden' })).toBeVisible();
  await expect.poll(() => page.locator('.welcome > img').evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  await context.setOffline(false);
});
