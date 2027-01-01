'use client';
import {useEffect} from 'react';
/** Merged: card design lives in one place (/design). Old links land there. */
export default function Page(){
 useEffect(()=>{location.replace('/design/')},[]);
 return <main style={{padding:32,textAlign:'center',fontFamily:'Tajawal,sans-serif'}}>
  <p>اندمج استوديو البطاقات مع صفحة التصميم.</p>
  <a href="/design/">افتح التصميم</a>
 </main>;
}
