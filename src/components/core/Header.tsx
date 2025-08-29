import Link from "next/link"

export default function Header() {
  return (
    <header className="flex items-center justify-between p-4 border-b">
      <Link href="/" className="font-bold">
        Kenya Real Estate
      </Link>
      <nav>
        <Link href="/properties" className="ml-4">
          Properties
        </Link>
        <Link href="/agents" className="ml-4">
          Agents
        </Link>
        <Link href="/contact" className="ml-4">
          Contact
        </Link>
      </nav>
    </header>
  )
}