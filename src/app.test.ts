import { describe, it, expect } from 'vitest'

describe('Proje başlangıç testi', () => {
  it('temel matematik çalışıyor', () => {
    expect(1 + 1).toBe(2)
  })

  it('string birleştirme çalışıyor', () => {
    expect('access' + '-lab').toBe('access-lab')
  })
})
