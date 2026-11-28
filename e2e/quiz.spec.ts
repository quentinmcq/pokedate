import { expect, test } from '@playwright/test'
import { dailyQuizPokemonId } from '../shared/utils/dailyQuiz'
import { todayInTimeZone } from '../shared/utils/date'
import { gotoHydrated, readSharedLink, trackConsoleErrors } from './helpers'

test.describe('Qui est-ce ? du jour', () => {
  test('fait deviner le Pokémon du jour, garde la partie et partage le résultat', async ({ page, request }) => {
    const errors = trackConsoleErrors(page)
    const answerId = dailyQuizPokemonId(todayInTimeZone('Europe/Paris'))
    const wrongId = answerId === 1 ? 4 : 1
    const nameOf = async (id: number) =>
      ((await (await request.get(`/api/pokemon/${id}?lang=fr`)).json()) as { name: string }).name
    const [answerName, wrongName] = await Promise.all([nameOf(answerId), nameOf(wrongId)])

    await gotoHydrated(page, '/')
    await page.getByRole('link', { name: /Le Pokémon mystère du jour/ }).click()
    await expect(page.getByRole('heading', { level: 1, name: 'Qui est-ce ?' })).toBeVisible()
    await expect(page.getByRole('img', { name: 'Silhouette du Pokémon mystère' })).toBeVisible()

    const guessInput = page.getByLabel('Ton essai')
    await guessInput.fill('Pas un Pokémon')
    await page.getByRole('button', { name: 'Valider' }).click()
    await expect(page.locator('#quiz-guess-error')).toContainText('Aucun Pokémon ne porte ce nom')

    await guessInput.fill(wrongName)
    await page.getByRole('button', { name: 'Valider' }).click()
    await expect(page.locator('.quiz__guess')).toHaveCount(1)
    await expect(page.getByText('5 essais restants')).toBeVisible()
    await expect(page.getByRole('heading', { name: 'Indices' })).toBeVisible()

    await page.reload()
    await expect(page.locator('.quiz__guess')).toHaveCount(1)

    await page.getByLabel('Ton essai').fill(answerName)
    await page.getByRole('button', { name: 'Valider' }).click()
    await expect(page.getByRole('heading', { name: `Bravo, c'était ${answerName} !` })).toBeVisible()
    await expect(page.getByRole('img', { name: answerName })).toBeVisible()

    const readCopied = await readSharedLink(page)
    await page.getByRole('button', { name: 'Partager mon résultat' }).click()
    const shared = (await readCopied()).replaceAll('\u00a0', ' ')
    expect(shared).toMatch(/^PokéDate · Qui est-ce \? du \d{2}\/\d{2}\/\d{4}\n[🟥🟨]🟩 2\/6\n🔥 Série : 1 jour /u)
    expect(shared).toContain('/qui-est-ce')
    expect(shared).not.toContain(answerName)

    await page.goto('/')
    await expect(page.getByText(/Trouvé aujourd'hui\s!\sSérie\s:\s1 jour/)).toBeVisible()
    expect(errors).toEqual([])
  })

  test('existe en anglais', async ({ page }) => {
    await gotoHydrated(page, '/en/whos-that-pokemon')
    await expect(page.getByRole('heading', { level: 1, name: "Who's that Pokémon?" })).toBeVisible()
    await expect(page.getByLabel('Your guess')).toBeVisible()
  })
})
