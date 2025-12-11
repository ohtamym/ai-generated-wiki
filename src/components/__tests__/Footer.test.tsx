import { render, screen } from '@testing-library/react'
import Footer from '../Footer'

describe('Footer', () => {
  it('コピーライトが表示される', () => {
    render(<Footer />)

    const currentYear = new Date().getFullYear()
    const copyright = screen.getByText(
      new RegExp(`© ${currentYear} Wiki Generator`)
    )

    expect(copyright).toBeInTheDocument()
  })

  it('利用規約リンクが表示される', () => {
    render(<Footer />)

    const termsLink = screen.getByRole('link', { name: '利用規約' })

    expect(termsLink).toBeInTheDocument()
    expect(termsLink).toHaveAttribute('href', '/terms')
  })

  it('プライバシーポリシーリンクが表示される', () => {
    render(<Footer />)

    const privacyLink = screen.getByRole('link', {
      name: 'プライバシーポリシー',
    })

    expect(privacyLink).toBeInTheDocument()
    expect(privacyLink).toHaveAttribute('href', '/privacy')
  })

  it('footerタグでレンダリングされる', () => {
    const { container } = render(<Footer />)

    const footer = container.querySelector('footer')

    expect(footer).toBeInTheDocument()
  })
})
