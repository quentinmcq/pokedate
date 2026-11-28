import { expect, test } from '@playwright/test'
import { gotoHydrated, trackConsoleErrors } from './helpers'

const meta = (name: string) => `meta[name="${name}"], meta[property="${name}"]`

test.describe('Pokémon par anniversaire', () => {
  test('montre les 10 Pokémon possibles d’un jour', async ({ page }) => {
    const errors = trackConsoleErrors(page)
    await gotoHydrated(page, '/anniversaire/17-octobre')
    await expect(page).toHaveTitle(/^Né le 17 octobre\s:\squel Pokémon es-tu\s\? · PokéDate$/)
    await expect(page.getByRole('heading', { level: 1 })).toHaveText(/^Né le 17 octobre\s:\squel Pokémon es-tu\s\?$/)
    await expect(page.locator('.lead')).toContainText('n°\u00a070x')

    const rows = page.locator('.birth-year')
    await expect(rows).toHaveCount(10)
    await expect(rows.first()).toContainText('Année qui finit par 0')
    await expect(rows.first()).toContainText('1990, 2000')
    await expect(rows.first()).toContainText('Nymphali')
    await expect(rows.nth(6).getByRole('link', { name: /Muplodocus/ })).toHaveAttribute(
      'href',
      '/pokemon/706-muplodocus',
    )
    await expect(rows.nth(6).getByText('Dragon')).toBeVisible()

    const neighbours = page.getByRole('navigation', { name: 'Jours voisins' })
    await expect(neighbours.getByRole('link', { name: '16 octobre' })).toHaveAttribute(
      'href',
      '/anniversaire/16-octobre',
    )
    await neighbours.getByRole('link', { name: '18 octobre' }).click()
    await expect(page).toHaveURL('/anniversaire/18-octobre')
    await expect(page.locator('.birth-year').first()).toContainText('N° 800')
    expect(errors).toEqual([])
  })

  test('révèle le Pokémon de la date complète', async ({ page }) => {
    // The reveal publishes a draw: its own address keeps parallel tests under the publication limit.
    await page.setExtraHTTPHeaders({ 'cf-connecting-ip': `e2e-${crypto.randomUUID()}` })
    await gotoHydrated(page, '/anniversaire/17-octobre')
    const form = page.locator('.birthday-form')
    await expect(form.getByLabel('Jour')).toHaveValue('17')
    await expect(form.getByLabel('Mois')).toHaveValue('10')
    await form.getByRole('button', { name: 'Révéler mon Pokémon' }).click()
    await expect(page.locator('#birthday-date-error')).not.toBeEmpty()

    await form.getByLabel('Année').fill('1996')
    await form.getByRole('button', { name: 'Révéler mon Pokémon' }).click()
    await expect(page).toHaveURL('/?date=1996-10-17')
    await expect(page.locator('.formula__num')).toHaveText('N° 706')
  })

  test('explique le 29 février et les dates miroirs', async ({ page }) => {
    await gotoHydrated(page, '/anniversaire/29-fevrier')
    await expect(page.locator('.birth-year')).toHaveCount(5)
    await expect(page.locator('.birthday-note')).toContainText('années bissextiles')
    await expect(page.locator('.birth-year').first()).toContainText('1980, 2000, 2020')

    await gotoHydrated(page, '/anniversaire/4-avril')
    await expect(page.locator('.birth-year')).toHaveCount(10)
    await expect(page.locator('.birthday-note')).toContainText('date miroir')
    const bonus = page.locator('.birth-year').first().locator('.birth-year__bonus')
    await expect(bonus).toContainText('(1980)')
    await expect(bonus.getByRole('link', { name: 'Vert-de-Fer' })).toHaveAttribute('href', '/pokemon/1010-vert-de-fer')
  })

  test('liste les 366 jours depuis le pied de page', async ({ page }) => {
    await gotoHydrated(page, '/')
    await page.getByRole('contentinfo').getByRole('link', { name: 'Pokémon par anniversaire' }).click()
    await expect(page).toHaveURL('/anniversaire')
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Quel Pokémon es-tu')
    await expect(page.locator('.birthday-month h2')).toHaveCount(12)
    await expect(page.locator('.birthday-month h2').first()).toHaveText('Janvier')
    await expect(page.locator('.birthday-month a')).toHaveCount(366)
    await page.getByRole('link', { name: '17 octobre' }).click()
    await expect(page).toHaveURL('/anniversaire/17-octobre')
  })

  test('relie les exemples de dates d’une fiche à leur jour', async ({ page }) => {
    await gotoHydrated(page, '/pokemon/25-pikachu')
    await page.getByRole('link', { name: '20/02/1995' }).click()
    await expect(page).toHaveURL('/anniversaire/20-fevrier')
    await expect(page.locator('.birth-year').nth(5)).toContainText('Pikachu')
  })
})

test.describe('Référencement des anniversaires', { tag: '@server' }, () => {
  test('la page d’un jour est indexable et liée à sa traduction', async ({ page }) => {
    await gotoHydrated(page, '/anniversaire/17-octobre')
    await expect(page.locator(meta('robots'))).toHaveAttribute('content', /^index/)
    await expect(page.locator(meta('description'))).toHaveAttribute('content', /Nymphali, Brutalibré, Dedenne/)
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
      'href',
      /pokedate\.fr\/anniversaire\/17-octobre$/,
    )
    await expect(page.locator('link[hreflang="en"]')).toHaveAttribute('href', /\/en\/birthday\/october-17$/)
    await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', /\/anniversaire\/17-octobre$/)
    await expect(page.locator(meta('og:title'))).toHaveAttribute('content', /Né le 17 octobre/)
  })

  test('la page anglaise a son adresse, son titre et ses liens de langue', async ({ page }) => {
    await gotoHydrated(page, '/en/birthday/october-17')
    await expect(page.locator('html')).toHaveAttribute('lang', 'en-GB')
    await expect(page).toHaveTitle('Born on October 17: which Pokémon are you? · PokéDate')
    await expect(page.locator('.birth-year')).toHaveCount(10)
    await expect(page.locator('.birth-year').first()).toContainText('Sylveon')
    await expect(
      page
        .locator('.birth-year')
        .nth(6)
        .getByRole('link', { name: /Goodra/ }),
    ).toHaveAttribute('href', '/en/pokemon/706-goodra')
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/en\/birthday\/october-17$/)
    await expect(page.locator('link[hreflang="fr"]')).toHaveAttribute('href', /\/anniversaire\/17-octobre$/)
    await expect(page.locator('link[hreflang="x-default"]')).toHaveAttribute('href', /\/anniversaire\/17-octobre$/)
    const neighbours = page.getByRole('navigation', { name: 'Neighbouring days' })
    await expect(neighbours.getByRole('link', { name: 'October 18' })).toHaveAttribute(
      'href',
      '/en/birthday/october-18',
    )
    await expect(neighbours.getByRole('link', { name: 'Every day of the year' })).toHaveAttribute(
      'href',
      '/en/birthday',
    )
  })

  test('l’index anglais renvoie vers les adresses anglaises', async ({ page }) => {
    await gotoHydrated(page, '/en/birthday')
    await expect(page).toHaveTitle('Which Pokémon are you by birthday? All 366 days · PokéDate')
    await expect(page.locator('.birthday-month a')).toHaveCount(366)
    await expect(page.getByRole('link', { name: 'October 17' })).toHaveAttribute('href', '/en/birthday/october-17')
    await expect(page.locator('link[hreflang="fr"]')).toHaveAttribute('href', /\/anniversaire$/)
  })

  test('redirige vers l’adresse de la langue et refuse les jours impossibles', async ({ page }) => {
    await page.goto('/en/birthday/17-octobre')
    await expect(page).toHaveURL('/en/birthday/october-17')
    const response = await page.goto('/anniversaire/30-fevrier')
    expect(response?.status()).toBe(404)
  })
})
