import React from 'react'

export default function Footer() {
  return (
    <footer className="border-t border-ink/10 py-10">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 px-6 text-sm text-ink/60 md:flex-row">
        <p>© {new Date().getFullYear()} Lumen. An MSc E-Learning Microservices project.</p>
        <p>Built with Spring Boot, Spring Cloud Gateway &amp; React.</p>
      </div>
    </footer>
  )
}
