import * as React from 'react'
import { storyblokEditable } from '@storyblok/react/rsc'
import AppBar from '../components/AppBar'
import Footer from '../components/Footer'
import type { PageContent } from '../content'
import Content from './Content'

export type PageProps = {
  blok: PageContent
}

function Page(props: PageProps) {
  // console.log('Page', props.blok.body);
  return (
    <div
      className="flex flex-col items-stretch"
      {...storyblokEditable(props.blok)}
    >
      <AppBar />
      {props.blok.body?.map((content, index) => (
        <Content
          blok={content}
          key={index}
        />
      ))}
      <Footer />
    </div>
  )
}

export default Page
