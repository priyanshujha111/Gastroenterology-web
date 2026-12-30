import { Link } from 'react-router-dom'

export default function NotFound() {
  return (
    <section className="mx-auto flex max-w-7xl flex-col items-start px-4 py-20 sm:px-5 sm:py-28 lg:px-6">
      <title>Page not found | MGA Gastroenterology</title>
      <meta name="robots" content="noindex" />
      <p className="font-display text-6xl text-primary sm:text-7xl">404</p>
      <h1 className="mt-4 font-display text-2xl font-medium text-primary sm:text-3xl">We couldn’t find that page.</h1>
      <p className="mt-3 text-text/70">It may have moved, or the link may be out of date.</p>
      <Link
        to="/"
        className="mt-8 inline-flex h-12 w-full items-center justify-center rounded-full bg-primary px-6 font-semibold text-white transition hover:bg-primary-dark active:scale-[0.98] sm:w-auto"
      >
        Back to home
      </Link>
    </section>
  )
}




//learning 



/**
 * Aaj ke notes – Remember these
 * - EC2 = Virtual server in AWS.
 * - AMI = Server template.
 * - Instance = Running virtual machine.
 * - Instance Type = CPU and RAM configuration.
 * - EBS = Persistent storage.
 * - Security Group = Virtual firewall.
 * - Key Pair = Secure login authentication.
 * - SSH = Secure remote server connection.                                           
 */