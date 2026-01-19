import NextImage from 'next/image'
import Link from 'next/link'
import AppBarView from '../components/AppBar'
import FooterView from '../components/Footer'

/**
 * Forbidden page displayed when a user attempts to access a resource
 * they don't have permission to view (403 error).
 */
export default function Forbidden() {
  return (
    <div className="flex flex-col items-stretch min-h-screen">
      <AppBarView />
      <div className="flex-1 self-stretch px-20 pt-24 flex flex-col justify-between items-center gap-12">
        <div className="flex flex-col justify-start items-center gap-6">
          <div className="flex flex-col justify-start items-center gap-2">
            <h1 className="justify-start text-stone-900 text-8xl font-extrabold">
              Whoa there!
            </h1>
            <h2 className="justify-start text-stone-900 text-2xl font-bold leading-10">
              403 error
            </h2>
            <p className="text-center justify-start text-stone-900 text-lg font-normal leading-7">
              Looks like you don&apos;t have permission to access this page.
            </p>
            <p className="text-center justify-start text-stone-900 text-lg font-normal leading-7">
              Try signing in or contact support if you think this is a mistake.
            </p>
          </div>
          <Link
            href="/"
            className="px-6 py-3 rounded-[10px] flex flex-col justify-center items-center gap-3 overflow-hidden text-white text-lg font-semibold leading-relaxed bg-stone-900 hover:bg-stone-800"
          >
            Back to Home
          </Link>
        </div>
        <NextImage
          src="/404.png"
          alt="A confused dog with glasses and a knitted sweater."
          className="object-cover translate-x-[-60px]"
          width={504}
          height={288}
        />
      </div>
      <FooterView />
    </div>
  )
}
