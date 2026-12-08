import WebsitePage from "@/components/WebsitePage";
import {getLandingConfig} from "@/lib/homepage-api";
import type {Metadata} from "next";
export async function generateMetadata({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{cmsPreview?:string}>}):Promise<Metadata>{const {slug}=await params;const preview=(await searchParams).cmsPreview==="1";const config=await getLandingConfig(slug);return {title:config?.pageTitle||slug,...(preview||!config?{robots:{index:false,follow:false}}:{})};}
export default async function LandingPage({params,searchParams}:{params:Promise<{slug:string}>;searchParams:Promise<{cmsPreview?:string}>}){const {slug}=await params;return <WebsitePage landingSlug={slug} preview={(await searchParams).cmsPreview==="1"}/>;}
