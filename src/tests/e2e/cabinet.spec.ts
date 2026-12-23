import { AxeBuilder } from '@axe-core/playwright'
import { expect, test as base, type Page } from '@playwright/test'
import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { scenarioIds } from '../../features/order/scenarios'

// Любая ошибка в консоли или на странице проваливает тест, в котором она возникла.
const test = base.extend({
  page: async ({ page }, run) => {
    const errors: string[] = []
    page.on('console', (message) => message.type() === 'error' && errors.push(message.text()))
    page.on('pageerror', (error) => errors.push(error.message))
    await run(page)
    expect(errors, 'ошибки в консоли').toEqual([])
  },
})

const widths = [360, 390, 768, 1024, 1440]
const sha256 = (data: Buffer) => createHash('sha256').update(data).digest('hex')
const pdfHash = sha256(readFileSync('public/documents/invoice-demo.pdf'))

const open = (page: Page, scenario?: string) => page.goto(scenario ? `/?scenario=${scenario}` : '/')
// Ссылка на счёт есть и в главном действии, и в карточке счёта.
const downloadLink = (page: Page) => page.getByRole('link', { name: 'Скачать счёт PDF' })
const heading = (page: Page) => page.getByRole('heading', { level: 1 })

test('главный экран: статус, 10 позиций, итог и реквизиты', async ({ page }) => {
  await open(page)
  await expect(heading(page)).toHaveText('Счёт готов')
  await expect(page.getByTestId('item')).toHaveCount(10)
  await expect(page.locator('[data-testid=item][data-state=matched]')).toHaveCount(9)
  await expect(page.getByTestId('total')).toHaveText(/131\s786\s₽/)
  await expect(page.getByTestId('payment')).toContainText('Ожидает оплаты')
  await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuetext', 'Подобрано 9 из 10')

  await page.getByText('Покупатель и плательщик').click()
  await expect(page.getByText('Учебный адрес, дом 0')).toBeVisible()
})

for (const width of [390, 1440]) {
  test(`неподобранная позиция не выглядит бесплатной, ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    await open(page)
    const pending = page.locator('[data-testid=item][data-state=pending]')
    await expect(pending).toHaveCount(1)
    await expect(pending).toContainText('Тройник DN160/110 45°')
    await expect(pending).toContainText('Ожидает подбора')
    await expect(pending.getByText('Уточняется')).toHaveCount(3)
    await expect(pending).not.toContainText('₽')
  })
}

test('скачивается исходный PDF', async ({ page }) => {
  await open(page)
  const downloading = page.waitForEvent('download')
  await page.getByTestId('buyer-action').getByRole('link', { name: 'Скачать счёт PDF' }).click()
  const download = await downloading
  expect(download.suggestedFilename()).toBe('DEMO-853933.pdf')
  expect(sha256(readFileSync(await download.path()))).toBe(pdfHash)
})

test('PDF открывается по прямой ссылке', async ({ request }) => {
  const response = await request.get('/documents/invoice-demo.pdf')
  expect(response.ok()).toBe(true)
  expect(response.headers()['content-type']).toContain('application/pdf')
})

test('переключатель проходит все сценарии, счёт доступен только после согласования', async ({ page }) => {
  await open(page, 'received')
  const next = page.getByRole('button', { name: 'Следующий сценарий' })
  const expected = [
    ['Заявка получена', 'Счёт ещё не выставлен', 0],
    ['Подбираем товары', 'Счёт ещё не выставлен', 0],
    ['Предложение ждёт вашего согласования', 'Счёт ещё не выставлен', 0],
    ['Счёт готов', 'Ожидает оплаты', 2],
    ['Счёт оплачен, готовим отгрузку', 'Оплачено', 1],
    ['Все товары подобраны', 'Счёт ещё не выставлен', 0],
  ] as const
  for (const [index, [title, payment, invoices]] of expected.entries()) {
    await expect(heading(page)).toHaveText(title)
    await expect(page.getByTestId('payment')).toContainText(payment)
    await expect(downloadLink(page)).toHaveCount(invoices)
    if (index < expected.length - 1) await next.click()
  }
  await expect(next).toBeDisabled()
  await page.reload()
  await expect(heading(page)).toHaveText('Все товары подобраны')
  await page.getByLabel('Сценарий', { exact: true }).selectOption('matching')
  await expect(heading(page)).toHaveText('Подбираем товары')
})

test('до подбора вместо суммы написано «Уточняется»', async ({ page }) => {
  await open(page, 'received')
  await expect(page.getByTestId('total')).toHaveText('Уточняется')
  await expect(page.locator('main')).not.toContainText('₽')
})

test('покупатель согласует предложение с клавиатуры и получает счёт', async ({ page }) => {
  await open(page, 'approval')
  const approve = page.getByRole('button', { name: 'Согласовать предложение' })
  for (let i = 0; i < 20; i++) {
    if (await approve.evaluate((element) => element === document.activeElement)) break
    await page.keyboard.press('Tab')
  }
  await expect(approve).toBeFocused()
  await page.keyboard.press('Enter')
  await expect(heading(page)).toHaveText('Счёт готов')
  await expect(heading(page)).toBeFocused()
  await expect(page.getByTestId('buyer-action')).toContainText('Предложение согласовано')
  await expect(page.getByTestId('buyer-action').getByRole('link', { name: 'Скачать счёт PDF' })).toBeVisible()
})

test('сверка названий: совпадения и параметр, которого не было в заявке', async ({ page }) => {
  await open(page)
  const items = page.getByTestId('item')
  await expect(items.nth(0)).toContainText('Совпадает: Ду110 = DN110, SN4, 3 м = 3000 мм')
  await expect(items.nth(7)).toContainText('В заявке не указано: SN4')
  await expect(page.getByText('В заявке не указано')).toHaveCount(1)
})

test('вопрос по позиции: сообщение копируется, согласование ждёт', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page, 'approval')
  const approve = page.getByRole('button', { name: 'Согласовать предложение' })
  const question = page.getByRole('button', { name: 'Есть вопрос по позиции 8' })
  await expect(page.getByRole('button', { name: /^Есть вопрос/ })).toHaveCount(9)
  await question.click()
  await expect(question).toHaveAttribute('aria-pressed', 'true')
  await expect(approve).toHaveCount(0)
  await page.getByRole('link', { name: 'Открыть сообщение' }).click()
  await expect(page.getByRole('region', { name: 'Сообщение менеджеру' })).toBeInViewport()
  await page.getByRole('button', { name: 'Скопировать сообщение' }).click()
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toContain('В заявке не указывали: SN4.')
  await question.click()
  await expect(approve).toBeVisible()
})

test('сводка по отгрузке фильтрует список, повторное нажатие возвращает все', async ({ page }) => {
  await open(page)
  const group = page.getByRole('button', { name: /^5-7 рабочих дней/ })
  await expect(group).toContainText(/2 позиции на 65\s942\s₽/)
  await group.click()
  await expect(page.getByTestId('item')).toHaveCount(2)
  await group.click()
  await expect(page.getByTestId('item')).toHaveCount(10)
})

test('поиск, фильтр и сброс не меняют итог', async ({ page }) => {
  await open(page)
  await page.getByRole('button', { name: /^Ожидают/ }).click()
  await expect(page.getByTestId('item')).toHaveCount(1)
  await page.getByLabel('Поиск по товарам').fill('муфта')
  await expect(page.getByTestId('item')).toHaveCount(0)
  await expect(page.getByTestId('total')).toHaveText(/131\s786\s₽/)
  await page.getByRole('button', { name: 'Показать все товары' }).click()
  await expect(page.getByTestId('item')).toHaveCount(10)
})

test('копируются номер заявки и реквизиты', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await open(page)
  const clipboard = () => page.evaluate(() => navigator.clipboard.readText())
  await page.getByRole('button', { name: 'Скопировать номер заявки' }).click()
  await expect(page.getByText('Скопировано')).toBeVisible()
  expect(await clipboard()).toBe('853933')
  await page.getByText('Покупатель и плательщик').click()
  await page.getByRole('button', { name: 'Скопировать реквизиты' }).click()
  await expect.poll(clipboard).toContain('ИНН: 0000000000')
})

for (const width of widths) {
  test(`${width}px: нет горизонтальной прокрутки и нарушений WCAG AA`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 })
    for (const scenario of scenarioIds) {
      await open(page, scenario)
      await expect(page.getByTestId('item')).toHaveCount(10)
      await page.getByText('Покупатель и плательщик').click()
      if (scenario === 'approval') await page.getByRole('button', { name: 'Есть вопрос по позиции 8' }).click()

      const overflow = await page.evaluate(() => {
        const limit = document.documentElement.clientWidth
        const outside = [...document.querySelectorAll('main *, header *, aside *')].filter(
          (element) => element.getBoundingClientRect().right > limit + 1,
        )
        // Текст ячейки, который шире самой ячейки, наезжает на соседнюю колонку.
        const spilled = [...document.querySelectorAll('td, th, dd')].filter(
          (element) => element.scrollWidth > element.clientWidth + 1,
        )
        return [...outside, ...spilled].map((element) => element.outerHTML.slice(0, 120))
      })
      expect(overflow, `${scenario}: выход за границы`).toEqual([])

      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze()
      expect(violations.map((violation) => `${scenario}: ${violation.id}`)).toEqual([])
    }
  })
}
