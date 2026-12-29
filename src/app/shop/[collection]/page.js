'use client';

import Image from "next/image";
import React, { useEffect, useState } from 'react';
import Firestore from '@/lib/firebase/Firestore'
import { useRouter } from 'next/navigation';
import { useParams } from 'next/navigation';
import '@/styles/globals.css';
import { inStock, SIZES } from '@/lib/inventory';
import TextOffset from '@/lib/components/TextOffset';
import Link from 'next/link';
import { collections } from '@/app/page.js';



export default function CollectionPage() {

  const params = useParams();
  const [products, setProducts] = useState([]);
  const firestore = new Firestore();
  const [loading, setLoading] = useState(true);
  

  const charLength = 12000;
  const [chars, setChars] = useState('');
  const matrixChars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789!@#$%^&*()_+-=[]{}|;:,.<>?ｱｲｳｴｵｶｷｸｹｺｻｼｽｾｿﾀﾁﾂﾃﾄﾅﾆﾇﾈﾉﾊﾋﾌﾍﾎﾏﾐﾑﾒﾓﾔﾕﾖﾗﾘﾙﾚﾛﾜｦﾝ'

  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);
        let data;
        let collection = params.collection
        if (collection == 'all') {
          data = await firestore.getAllProducts();
        } else {
          data = await firestore.getProductsByCollection(collection)
        }
        data.sort((a, b) => b.stock - a.stock)
        setProducts(data);
      } catch (err) {
        console.log("Error getting products from firestore")
      } finally {
        setLoading(false)
      }
    };

    fetchData();
  }, [params.collection])

  // For matrix effect
  useEffect(() => {
    const generateChars = () => {
      let result = '';
      for (let i = 0; i < charLength; i++)
      {
        result += matrixChars[Math.floor(Math.random() * matrixChars.length)];
      }
      return result;
    };

    setChars(generateChars());

    const interval = setInterval(() => {
      setChars(generateChars());
    }, 150);

    return () => clearInterval(interval);

  }, []);



  return (
    <div className="pt-0">
      <div className="fixed inset-0 w-full h-full overflow-hidden pointer-events-none z-[-1]">
        <div className="w-full h-full text-teal-700 opacity-38 text-m leading-tight break-all whitespace-pre-wrap p-2">
          {chars}
        </div>
      </div>
      <h1 className="text-4xl flex items-center justify-center mt-0 font-extrabold py-0">{ params.collection }</h1>
      <img src="/images/cyber_line.png" className="w-160 mx-auto my-8 mt-3 max-w-[90%]"/>
      {/* collection picker: one icon per collection, the one you're on is lit */}
      <nav className="flex flex-wrap justify-center gap-1.5 px-4 mb-10">
        {['all', ...collections].map(name => (
          <Link
            key={name}
            href={`/shop/${name}`}
            title={name}
            className={`relative w-11 h-11 rounded-full flex items-center justify-center transition-all duration-300 ease-out ${name === 'all' ? 'text-sm border-2 border-white/60 bg-linear-to-b from-white/30 via-white/5 to-black/40 backdrop-blur-sm shadow-[inset_0_0_0_3px_rgba(0,0,0,0.35),inset_0_3px_6px_rgba(255,255,255,0.35)]' : ''} ${params.collection === name ? 'opacity-100 scale-110' : 'opacity-40 hover:opacity-100'}`}
          >
            {name === 'all' ? 'all' : <Image src={`/images/Icons/${name}.webp`} alt={name} width={44} height={44} />}
            {/* small glowing square under the one you're on */}
            {params.collection === name && (
              <span className="absolute -bottom-3 w-1.5 h-1.5 bg-white shadow-[0_0_6px_white] animate-fade-in" />
            )}
          </Link>
        ))}
      </nav>
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-10 px-8">
        {products.map(product => (
            <Card
              key={product.id}
              name={product.name}
              slug={product.slug}
              price={product.priceUSD}
              stock={product.stock}
              collection={product.collection}
              product={product}
            />
          ))}
      </div>
    </div>
  );
}

export function Card({ name, slug, price, stock, collection, product }) {
  const router = useRouter();

  const handleClick = () => {
    router.push(`/shop/all/${slug}`);
  };

  return (
    <div
      onClick={handleClick}
      className="relative isolate max-w-[380px] min-h-[100px] w-full h-full mx-auto rounded p-5 overflow-hidden shadow-md"
    >
      <Image 
        src={`/images/Icons/${collection}.webp`}
        alt="Cool looking icon"
        width={70}
        height={70}
        className="absolute top-0 right-0 z-20"
      />
      {/* BORDER IMAGE - slightly scaled taller on Y axis */}
      <Image
        src="/images/Borders/border2 thin fadde.webp"
        alt="Border"
        fill
        className="pointer-events-none z-10"
        style={{ transform: 'scale(1.05, 1.05)' }}
        loading="eager"
      />

      {/* CARD IMAGE */}
      <div className="aspect-square relative w-full rounded-lg overflow-hidden z-4 translate-y-[10px] mix-blend-normal">
        <div className="absolute inset-0 bg-black/10 backdrop-blur-xs" />
        <Image
          src={`/images/Clothes/${slug}1.webp`}
          alt={name}
          className="object-cover rounded-t pointer-events-none scale-[0.9] z-10"
          fill
          sizes="(min-width: 1024px) 25vw, (min-width: 768px) 33vw, 50vw"
          style={{ filter: 'drop-shadow(0 0 15px rgba(180, 140, 280, 0.4))' }}
        />
      </div>

      {/* TEXT */}
      <div className="p-4 py-6 pt-2 text-white bg-black relative z-0">
        <h2 className="text-lg font-semibold"><TextOffset>{name}</TextOffset></h2>
        <p className="text-md">{inStock(product) ? `$${price}` : '???'}</p>
        <p className="text-xs">[{inStock(product) ? 'available' : 'SUPPLY_LOCKED'}]</p>
      </div>
    </div>
  );
}
