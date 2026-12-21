import {mkdir,readFile,writeFile} from 'node:fs/promises';
import path from 'node:path';

const root=process.cwd();
const pages=JSON.parse(await readFile(path.join(root,'data/zh-resources.json'),'utf8'));
const sitePages=JSON.parse(await readFile(path.join(root,'data/zh-site-pages.json'),'utf8'));
const managedContent=JSON.parse(await readFile(path.join(root,'data/default-content.json'),'utf8'));
const register='https://academyoneprivatetuition.teachworks.com/form/academy-one-private-tutoring-student-registration-form';
const esc=value=>String(value).replace(/[&<>\"]/g,char=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[char]));
const firstName=name=>String(name||'').replace(/^Dr\s+/i,'').trim().split(/\s+/)[0];

function nav(currentSlug){
  return `<aside class="trial-banner" aria-label="试课信息"><div class="trial-banner-inner"><p>一对一试课按单次 1.5 小时课程收费；小班试课每 1.5 小时 $75。</p><a href="/contact/#trial-lesson">预约试课</a></div></aside><header class="site-header"><div class="header-inner"><a class="brand" href="/" aria-label="Academy One 首页"><img src="/assets/academy-one-crest.png" alt=""><span><strong>Academy One</strong><small>Private Tuition</small></span></a><nav class="primary-nav" aria-label="主导航"><a href="/courses">课程</a><a href="/zh/pricing/">学费</a><a href="/zh/tutors/">师资</a><a href="/timetable">课程表</a><a href="/careers/">招聘</a><a href="/contact/">联系</a><details class="nav-resources"><summary>资源</summary><div class="nav-resources-menu"><a href="/zh/resources/atar-calculator/">ATAR 估算工具</a><a href="/zh/resources/how-is-atar-calculated/">ATAR 如何计算</a><a href="/zh/resources/hsc-scaling/">HSC Scaling 详解</a><a href="/zh/resources/hsc-study-tips/">HSC 学习建议</a><a href="/zh/resources/selective-oc-guides/">精英中学 / OC 指南</a></div></details></nav><div class="header-actions"><a class="language-switch" href="/${currentSlug}/" data-language="en" lang="en-AU">English</a><a class="header-cta" href="${register}" target="_blank" rel="noopener">报名</a></div></div></header>`;
}

function footer(){
  return `<footer class="site-footer"><div class="footer-inner"><div class="footer-grid"><div><img class="footer-logo" src="/assets/academy-one-logo.png" alt="Academy One Private Tuition"><p>Suite 1, Level 11, 815 Pacific Highway<br>Chatswood NSW 2067</p></div><div><h3>课程</h3><a href="/tutoring/maths/">数学辅导</a><a href="/tutoring/english/">英语辅导</a><a href="/zh/hsc-tutoring/">HSC 辅导</a><a href="/timetable">小班课程表</a><a href="/zh/pricing/">学费</a></div><div><h3>中心信息</h3><a href="/credit">请假、取消与课时抵扣政策</a><a href="/zh/resources/atar-calculator/">ATAR 估算工具</a><a href="/zh/resources/how-is-atar-calculated/">ATAR 如何计算</a><a href="/careers/">招聘</a><a href="/contact/">联系</a><a href="https://www.google.com/search?q=Academy+One+Private+Tuition+Chatswood" target="_blank" rel="noopener">Google 评价</a></div><div><h3>联系方式</h3><a href="tel:+61486017931">0486 017 931</a><p>微信：academyonechatswood</p><a href="mailto:operations@academyone.com.au">operations@academyone.com.au</a><a href="mailto:admin@academyone.com.au">admin@academyone.com.au</a></div></div><div class="copyright">© 2026 Academy One Private Tuition · Chatswood NSW</div></div></footer>`;
}

function pageHtml(page){
  const english=`https://academyone.com.au/${page.slug}/`;
  const canonical=`https://academyone.com.au/zh/${page.slug}/`;
  const faqJson=page.faq.map(([question,answer])=>({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}));
  const schema=[
    {'@context':'https://schema.org','@type':'EducationalOrganization',name:'Academy One Private Tuition',url:'https://academyone.com.au/',telephone:'+61486017931',email:'operations@academyone.com.au',address:{'@type':'PostalAddress',streetAddress:'Suite 1, Level 11, 815 Pacific Highway',addressLocality:'Chatswood',addressRegion:'NSW',postalCode:'2067',addressCountry:'AU'}},
    {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'首页',item:'https://academyone.com.au/'},{'@type':'ListItem',position:2,name:page.title,item:canonical}]},
    {'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqJson},
    {'@context':'https://schema.org','@type':'Article',inLanguage:'zh-Hans-AU',headline:page.title,dateModified:'2026-09-25',author:{'@type':'Organization',name:'Academy One 教学团队'},publisher:{'@type':'EducationalOrganization',name:'Academy One Private Tuition'},mainEntityOfPage:canonical}
  ];
  const processTitle=page.slug.includes('how-is-atar')?'ATAR 计算过程':page.slug.includes('scaling')?'HSC Scaling 的基本过程':'可以实际执行的方法';
  return `<!doctype html><html lang="zh-Hans-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(page.title)} | Academy One</title><meta name="description" content="${esc(page.meta)}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en-AU" href="${english}"><link rel="alternate" hreflang="zh-Hans-AU" href="${canonical}"><link rel="alternate" hreflang="x-default" href="${english}"><meta property="og:type" content="article"><meta property="og:locale" content="zh_AU"><meta property="og:locale:alternate" content="en_AU"><meta property="og:title" content="${esc(page.title)} | Academy One"><meta property="og:description" content="${esc(page.meta)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="https://academyone.com.au/assets/academy-one-classroom.jpg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Libre+Baskerville:wght@400;700&family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/seo-pages.css"><script type="application/ld+json">${JSON.stringify(schema)}</script></head><body>${nav(page.slug)}<main><div class="breadcrumbs"><a href="/">首页</a> <span aria-hidden="true">/</span> ${esc(page.type)} <span aria-hidden="true">/</span> ${esc(page.title)}</div><article><section class="hero"><img class="hero-image" src="/assets/academy-one-classroom.jpg" width="1672" height="941" alt="Academy One Chatswood 辅导课堂" fetchpriority="high"><div class="hero-inner"><div class="hero-copy"><p class="eyebrow">${esc(page.type)} · 悉尼</p><h1>${esc(page.h1)}</h1><p class="hero-lede">${esc(page.lede)}</p><div class="hero-actions"><a class="button" href="${register}" target="_blank" rel="noopener">提交报名意向</a><a class="text-link" href="/contact/">联系 Academy One →</a></div></div></div></section><section class="proof" aria-label="Academy One 简介"><div class="proof-inner"><div class="proof-item"><strong>98</strong><span>资深导师学生的 ATAR 中位数</span></div><div class="proof-item"><strong>2017</strong><span>自 2017 年开始辅导学生</span></div><div class="proof-item"><strong>Chatswood</strong><span>提供线下与线上课程</span></div></div></section><section class="section reveal"><div class="section-grid"><div><p class="eyebrow">核心要点</p><h2>${esc(page.introTitle)}</h2></div><div class="prose">${page.intro.map(text=>`<p>${esc(text)}</p>`).join('')}</div></div></section><section class="section reveal"><div class="section-grid"><div><p class="eyebrow">需要理解的概念</p><h2>作出决定前，先掌握这些重点。</h2></div><div class="levels">${page.levels.map(([title,text])=>`<section class="level"><h3>${esc(title)}</h3><p>${esc(text)}</p></section>`).join('')}</div></div></section><section class="section reveal"><div class="section-grid"><div><p class="eyebrow">具体方法</p><h2>${processTitle}</h2></div><ol class="topic-list">${page.topics.map(([title,text],index)=>`<li><span>0${index+1}</span><div><h3>${esc(title)}</h3><p>${esc(text)}</p></div></li>`).join('')}</ol></div></section><section class="section reveal"><div class="section-grid"><div><p class="eyebrow">常见问题</p><h2>${esc(page.type.replace('指南',''))}常见问题</h2></div><div class="faq-list">${page.faq.map(([question,answer])=>`<details><summary>${esc(question)}</summary><p>${esc(answer)}</p></details>`).join('')}</div></div></section><section class="section reveal editorial-meta"><div class="section-grid"><div><p class="eyebrow">编辑信息</p><h2>经过审核，并列明资料来源。</h2></div><div class="prose"><p><strong>由 Academy One 教学团队审核。</strong><br>最后审核日期：2026 年 9 月 25 日。</p><h3>主要资料来源</h3><ul class="source-list">${page.sources.map(([label,url])=>`<li><a href="${url}" target="_blank" rel="noopener">${esc(label)} ↗</a></li>`).join('')}</ul></div></div></section></article><section class="related"><div class="related-inner"><p class="eyebrow">继续浏览</p><h2>找到适合学生的下一步。</h2><div class="related-links">${page.related.map(([url,label])=>`<a href="${url}">${esc(label)} →</a>`).join('')}</div></div></section><section class="final-cta"><h2>告诉我们学生接下来需要什么。</h2><p>请提供学生年级、科目、目前遇到的困难和适合的上课时间。我们会协助推荐合适的导师和课程形式。</p><a class="button" href="/contact/">联系 Academy One</a></section></main>${footer()}<script src="/assets/seo-pages.js" defer></script></body></html>`;
}

function standaloneHtml({slug,title,meta,h1,lede,body}){
  const english=`https://academyone.com.au/${slug}/`;
  const canonical=`https://academyone.com.au/zh/${slug}/`;
  const schema=[
    {'@context':'https://schema.org','@type':'EducationalOrganization',name:'Academy One Private Tuition',url:'https://academyone.com.au/',telephone:'+61486017931',email:'operations@academyone.com.au',address:{'@type':'PostalAddress',streetAddress:'Suite 1, Level 11, 815 Pacific Highway',addressLocality:'Chatswood',addressRegion:'NSW',postalCode:'2067',addressCountry:'AU'}},
    {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'首页',item:'https://academyone.com.au/'},{'@type':'ListItem',position:2,name:title,item:canonical}]}
  ];
  return `<!doctype html><html lang="zh-Hans-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | Academy One</title><meta name="description" content="${esc(meta)}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en-AU" href="${english}"><link rel="alternate" hreflang="zh-Hans-AU" href="${canonical}"><link rel="alternate" hreflang="x-default" href="${english}"><meta property="og:type" content="website"><meta property="og:locale" content="zh_AU"><meta property="og:locale:alternate" content="en_AU"><meta property="og:title" content="${esc(title)} | Academy One"><meta property="og:description" content="${esc(meta)}"><meta property="og:url" content="${canonical}"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Libre+Baskerville:wght@400;700&family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/seo-pages.css"><script type="application/ld+json">${JSON.stringify(schema)}</script></head><body>${nav(slug)}<main><div class="breadcrumbs"><a href="/">首页</a> <span aria-hidden="true">/</span> ${esc(title)}</div><section class="page-intro"><p class="eyebrow">Academy One · Chatswood</p><h1>${esc(h1)}</h1>${lede?`<p>${esc(lede)}</p>`:''}</section>${body}</main>${footer()}<script src="/assets/seo-pages.js" defer></script></body></html>`;
}

function buildTutorSlugs(tutors){
  // A tutor whose id is their first name keeps that URL; anyone else sharing the first name uses their id.
  const base=tutor=>firstName(tutor.en?.name).toLowerCase().normalize('NFKD').replace(/[^a-z0-9]+/g,'-').replace(/^-+|-+$/g,'');
  const used=new Set(tutors.filter(tutor=>base(tutor)&&base(tutor)===String(tutor.id)).map(tutor=>String(tutor.id)));
  const slugs=new Map();
  for(const tutor of tutors){
    let slug=base(tutor);
    if(slug!==String(tutor.id)&&(!slug||used.has(slug)))slug=String(tutor.id);
    used.add(slug);
    slugs.set(tutor.id,slug);
  }
  return slugs;
}
const tutorSlugs=buildTutorSlugs(managedContent.tutors);
const visibleTutors=managedContent.tutors.filter(tutor=>!tutor.hidden);

const tutorSections=[['bio','学历与资质'],['subject','教授科目'],['experience','教学与职业经历'],['approach','教学方法'],['result','学生成绩']];
const tutorResultsNote='学生成绩因起点、出勤、投入程度与持续努力而异。';
function tutorBodyHtml(p={}){
  return `<div class="tutor-profile-body">${tutorSections.map(([field,heading])=>`<section class="tutor-section" data-section="${field}"${p[field]?'':' hidden'}><h2>${heading}</h2><p data-field="${field}">${esc(p[field]||'')}</p></section>`).join('')}<p class="tutor-results-note" data-section="result"${p.result?'':' hidden'}>${tutorResultsNote}</p></div>`;
}
function tutorFactsHtml(p={},name=''){
  return `<aside class="tutor-profile-facts"><dl><div><dt>导师等级</dt><dd data-field="role">${esc(p.role||'')}</dd></div><div><dt>资历</dt><dd data-field="qual">${esc(p.qual||'')}</dd></div><div><dt>授课形式</dt><dd>一对一或小班，Chatswood 校区或线上。当前可约时间请在咨询时确认。</dd></div></dl><div class="tutor-profile-actions"><a class="button" href="/contact/"><span>咨询 <span data-field="name">${esc(name)}</span></span></a><a class="text-link" href="${register}" target="_blank" rel="noopener">学生注册 →</a></div></aside>`;
}

function tutorProfileHtml(tutor){
  const p=tutor.zh;
  const name=firstName(p.name);
  const slug=tutorSlugs.get(tutor.id);
  const english=`https://academyone.com.au/tutors/${slug}/`;
  const canonical=`https://academyone.com.au/zh/tutors/${slug}/`;
  const title=`${name}｜${p.tag||'Academy One'}导师`;
  const meta=`${name}：Academy One ${p.role}，教授 ${p.subjectShort||p.subject}。${p.qual}。`.slice(0,200);
  const schema=[
    {'@context':'https://schema.org','@type':'ProfilePage',inLanguage:'zh-Hans-AU',name:title,url:canonical,description:meta,mainEntity:{'@type':'Person',name,jobTitle:p.role,description:p.hook,knowsAbout:p.subject,worksFor:{'@type':'EducationalOrganization',name:'Academy One Private Tuition',url:'https://academyone.com.au/'}}},
    {'@context':'https://schema.org','@type':'BreadcrumbList',itemListElement:[{'@type':'ListItem',position:1,name:'首页',item:'https://academyone.com.au/'},{'@type':'ListItem',position:2,name:'导师团队',item:'https://academyone.com.au/zh/tutors/'},{'@type':'ListItem',position:3,name,item:canonical}]}
  ];
  const related=visibleTutors.filter(other=>other.id!==tutor.id&&other.group===tutor.group).slice(0,3);
  const relatedHtml=related.map(other=>`<article class="level"><p class="eyebrow">${esc(other.zh.role)}</p><h3>${esc(firstName(other.zh.name))}</h3><p><strong>${esc(other.zh.qual)}</strong><br>${esc(other.zh.hook)}</p><a class="text-link" href="/zh/tutors/${esc(tutorSlugs.get(other.id))}/">查看简介 →</a></article>`).join('');
  const groupLabel={english:'英语',maths:'数学',humanities:'人文'}[tutor.group]||'';
  const body=`<section class="tutor-profile section-wide" data-tutor-id="${esc(tutor.id)}">${tutorFactsHtml(p,name)}${tutorBodyHtml(p)}</section>${related.length?`<section class="tutor-related section-wide"><h2>其他${groupLabel}导师</h2><div class="levels">${relatedHtml}</div></section>`:''}<p class="tutor-back section-wide"><a class="text-link" href="/zh/tutors/">← 全部导师</a></p>`;
  return `<!doctype html><html lang="zh-Hans-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(title)} | Academy One</title><meta name="description" content="${esc(meta)}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en-AU" href="${english}"><link rel="alternate" hreflang="zh-Hans-AU" href="${canonical}"><link rel="alternate" hreflang="x-default" href="${english}"><meta property="og:type" content="profile"><meta property="og:locale" content="zh_AU"><meta property="og:locale:alternate" content="en_AU"><meta property="og:title" content="${esc(title)} | Academy One"><meta property="og:description" content="${esc(meta)}"><meta property="og:url" content="${canonical}"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Libre+Baskerville:wght@400;700&family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/seo-pages.css"><script type="application/ld+json">${JSON.stringify(schema)}</script></head><body>${nav(`tutors/${slug}`)}<main><div class="breadcrumbs"><a href="/">首页</a> <span aria-hidden="true">/</span> <a href="/zh/tutors/">导师团队</a> <span aria-hidden="true">/</span> <span data-field="name">${esc(name)}</span></div><section class="page-intro tutor-intro"><p class="eyebrow" data-field="eyebrow">${esc(p.role)} · ${esc(p.tag||tutor.group)}</p><h1 data-field="name">${esc(name)}</h1><p data-field="hook">${esc(p.hook)}</p></section>${body}</main>${footer()}<script src="/assets/seo-pages.js" defer></script></body></html>`;
}

function tutorProfileTemplateHtml(){
  return `<!doctype html><html lang="zh-Hans-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>导师简介 | Academy One</title><meta name="robots" content="noindex"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Libre+Baskerville:wght@400;700&family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/seo-pages.css"></head><body>${nav('tutors')}<main><div class="breadcrumbs"><a href="/">首页</a> <span aria-hidden="true">/</span> <a href="/zh/tutors/">导师团队</a> <span aria-hidden="true">/</span> <span data-field="name"></span></div><section class="page-intro tutor-intro"><p class="eyebrow" data-field="eyebrow"></p><h1 data-field="name">正在加载导师简介…</h1><p data-field="hook"></p></section><section class="tutor-profile section-wide" data-tutor-template>${tutorFactsHtml()}${tutorBodyHtml()}</section><p class="tutor-back section-wide"><a class="text-link" href="/zh/tutors/">← 全部导师</a></p></main>${footer()}<script src="/assets/seo-pages.js" defer></script></body></html>`;
}

function tutorDirectoryHtml(){
  const cards=managedContent.tutors.filter(tutor=>!tutor.hidden).map(tutor=>{
    const profile=tutor.zh;
    const displayName=firstName(profile.name);
    return `<article class="profile-card" id="${esc(tutor.id)}"><p class="eyebrow">${esc(profile.role)} · ${esc(profile.tag||tutor.group)}</p><h2>${esc(displayName)}</h2><p class="profile-subject"><strong>授课科目：</strong>${esc(profile.subject)}</p><p>${esc(profile.hook)}</p><p class="profile-links"><a class="text-link" href="/zh/tutors/${esc(tutorSlugs.get(tutor.id))}/">查看完整简介 →</a><a class="text-link" href="/contact/">咨询 ${esc(displayName)} →</a></p></article>`;
  }).join('');
  return standaloneHtml({slug:'tutors',title:'Chatswood 与线上导师团队',meta:'查看 Academy One 英语、数学与科学导师的中文简介、授课科目、学历和教学经验。',h1:'认识 Academy One 导师团队。',lede:'浏览目前公开并经过确认的导师资料。具体课程匹配、授课形式与时间会在咨询时确认。',body:`<section class="directory section-wide">${cards}</section>`});
}

function pricingHtml(){
  const table=(heading,rows)=>`<section class="price-block"><h2>${heading}</h2><p class="price-block-note">每小时价格 · 每节课至少 1.5 小时</p><div class="price-scroll"><table><thead><tr><th>导师类别</th><th>Years 7–10<br>每小时</th><th>Years 11–12<br>每小时</th></tr></thead><tbody>${rows.map(row=>`<tr><th>${esc(row.labelZh)}</th>${row.values.slice(0,2).map(value=>`<td>${value==null?'暂不提供':`$${value}${row.plus?'+':''}`}</td>`).join('')}</tr>`).join('')}</tbody></table></div></section>`;
  const body=`<div class="section-wide pricing-page">${table('英语辅导',managedContent.pricing.english)}${table('数学辅导',managedContent.pricing.maths)}${table('理科辅导',managedContent.pricing.humanitiesScience)}${table('人文辅导',managedContent.pricing.economicsBusiness)}<section class="price-block"><h2>小班课</h2><div class="group-prices"><p><strong>英文</strong><span>每学期 $750<br>每周 90 分钟</span></p></div><p class="group-note">7–10 年级。请查看 <a href="/timetable">2027 年 Term 1 课程表</a>。预订前请联系行政团队，确认适用的导师类别、课时长度、可上课时间及整学期费用。</p></section><p class="fine-print">所有一对一价格均为每小时价格，每节课最低时长为 1.5 小时。价格适用于整学期报名。缺课、退款和课时抵扣规则请查看<a href="/credit">相关政策</a>。</p></div>`;
  return standaloneHtml({slug:'pricing',title:'2027 年的价目表',meta:'Academy One 2027 年英语、数学、人文与科学一对一辅导费用及 Chatswood 小班 package 价格。',h1:'2027 年的价目表',lede:'',body});
}

function servicePageHtml(page){
  const english=`https://academyone.com.au/${page.slug}/`;
  const canonical=`https://academyone.com.au/zh/${page.slug}/`;
  const faqJson=page.faq.map(([question,answer])=>({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}));
  const schema=[
    {'@context':'https://schema.org','@type':'EducationalOrganization',name:'Academy One Private Tuition',url:'https://academyone.com.au/',telephone:'+61486017931',email:'operations@academyone.com.au'},
    {'@context':'https://schema.org','@type':'Service',name:page.title,inLanguage:'zh-Hans-AU',provider:{'@type':'EducationalOrganization',name:'Academy One Private Tuition'},areaServed:'Sydney NSW',url:canonical},
    {'@context':'https://schema.org','@type':'FAQPage',mainEntity:faqJson}
  ];
  return `<!doctype html><html lang="zh-Hans-AU"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${esc(page.title)} | Academy One</title><meta name="description" content="${esc(page.meta)}"><link rel="canonical" href="${canonical}"><link rel="alternate" hreflang="en-AU" href="${english}"><link rel="alternate" hreflang="zh-Hans-AU" href="${canonical}"><link rel="alternate" hreflang="x-default" href="${english}"><meta property="og:type" content="website"><meta property="og:locale" content="zh_AU"><meta property="og:locale:alternate" content="en_AU"><meta property="og:title" content="${esc(page.title)} | Academy One"><meta property="og:description" content="${esc(page.meta)}"><meta property="og:url" content="${canonical}"><meta property="og:image" content="https://academyone.com.au/assets/academy-one-classroom.jpg"><link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin><link href="https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700;800&family=Libre+Baskerville:wght@400;700&family=Noto+Sans+SC:wght@400;500;600;700&family=Noto+Serif+SC:wght@500;700&display=swap" rel="stylesheet"><link rel="stylesheet" href="/assets/seo-pages.css"><script type="application/ld+json">${JSON.stringify(schema)}</script></head><body>${nav(page.slug)}<main><div class="breadcrumbs"><a href="/">首页</a> <span aria-hidden="true">/</span> ${esc(page.title)}</div><section class="hero"><img class="hero-image" src="/assets/academy-one-classroom.jpg" width="1672" height="941" alt="Academy One HSC 辅导课堂" fetchpriority="high"><div class="hero-inner"><div class="hero-copy"><p class="eyebrow">${esc(page.type)} · 悉尼</p><h1>${esc(page.h1)}</h1><p class="hero-lede">${esc(page.lede)}</p><div class="hero-actions"><a class="button" href="${register}" target="_blank" rel="noopener">提交报名意向</a><a class="text-link" href="/contact/">联系 Academy One →</a></div></div></div></section><section class="proof" aria-label="Academy One 简介"><div class="proof-inner"><div class="proof-item"><strong>98</strong><span>资深导师学生的 ATAR 中位数</span></div><div class="proof-item"><strong>2017</strong><span>自 2017 年开始辅导学生</span></div><div class="proof-item"><strong>Chatswood</strong><span>提供线下与线上课程</span></div></div></section><section class="section reveal"><div class="section-grid"><div><p class="eyebrow">我们的教学方式</p><h2>${esc(page.introTitle)}</h2></div><div class="prose">${page.intro.map(text=>`<p>${esc(text)}</p>`).join('')}</div></div></section><section class="section reveal"><div class="section-grid"><div><p class="eyebrow">课程范围</p><h2>根据学生的课程与下一阶段目标提供支持。</h2></div><div class="levels">${page.levels.map(([title,text])=>`<section class="level"><h3>${esc(title)}</h3><p>${esc(text)}</p></section>`).join('')}</div></div></section><section class="section reveal"><div class="section-grid"><div><p class="eyebrow">辅导流程</p><h2>用清晰的循环持续推进。</h2></div><ol class="topic-list">${page.topics.map(([title,text],index)=>`<li><span>0${index+1}</span><div><h3>${esc(title)}</h3><p>${esc(text)}</p></div></li>`).join('')}</ol></div></section><section class="section reveal"><div class="section-grid"><div><p class="eyebrow">常见问题</p><h2>咨询前可能想了解的问题。</h2></div><div class="faq-list">${page.faq.map(([question,answer])=>`<details><summary>${esc(question)}</summary><p>${esc(answer)}</p></details>`).join('')}</div></div></section><section class="related"><div class="related-inner"><p class="eyebrow">继续浏览</p><h2>为 HSC 学年建立更清晰的路径。</h2><div class="related-links">${page.related.map(([url,label])=>`<a href="${url}">${esc(label)} →</a>`).join('')}</div></div></section><section class="final-cta"><h2>告诉我们学生接下来需要什么。</h2><p>请提供学生年级、科目、目前遇到的困难和适合的上课时间。我们会协助推荐合适的导师和课程形式。</p><a class="button" href="/contact/">联系 Academy One</a></section></main>${footer()}<script src="/assets/seo-pages.js" defer></script></body></html>`;
}

function localizeCalculator(html){
  const replacements=[
    ['<html lang="en-AU">','<html lang="zh-Hans-AU">'],
    ['Estimate your NSW ATAR by entering your HSC courses and expected marks. See which courses contribute to your best 10 units.','输入预计 HSC 成绩，估算新州 ATAR，并了解哪些课程会计入最佳 10 units。'],
    ['NSW ATAR Calculator — Academy One','新州 ATAR 估算工具 — Academy One'],
    ['<link rel="canonical" href="https://academyone.com.au/resources/atar-calculator/">','<link rel="canonical" href="https://academyone.com.au/zh/resources/atar-calculator/">'],
    ['<meta property="og:url" content="https://academyone.com.au/resources/atar-calculator/">','<meta property="og:url" content="https://academyone.com.au/zh/resources/atar-calculator/">'],
    ['Academy One NSW ATAR Calculator','Academy One 新州 ATAR 估算工具'],
    ['A planning calculator that estimates a NSW ATAR from expected HSC marks using Academy One\'s model.','使用 Academy One 模型，根据预计 HSC 成绩进行学习规划的 ATAR 估算工具。'],
    ['<a class="language-link" href="/zh/resources/atar-calculator/" lang="zh-Hans">中文</a>','<a class="language-link" href="/resources/atar-calculator/" lang="en-AU">English</a>'],
    ['href="/resources/how-is-atar-calculated/"','href="/zh/resources/how-is-atar-calculated/"'],
    ['How ATAR is calculated','ATAR 如何计算'],
    ['Trial lesson information','试课信息'],
    ['Private trials are one-off 1.5-hour lessons at the applicable private rate. Group trials are $75 for 1.5 hours.','一对一试课按单次 1.5 小时课程收费；小班试课每 1.5 小时 $75。'],
    ['Book your trial lesson','预约试课'],
    ['NSW HSC · Study planning tool','NSW HSC · 学习规划工具'],
    ['Where could your marks take you?','你的成绩可能对应怎样的 ATAR？'],
    ['Add your courses and expected HSC marks. The calculator includes at least 2 units of English, then selects your best 10 units to produce a planning estimate.','添加课程和预计 HSC 成绩。估算工具会先计入至少 2 units 英语，再选出最佳 10 units，提供用于规划的 ATAR 估算。'],
    ['About this estimate','关于本次估算'],
    ['Academy One simulation 2026.09. This is a rough planning estimate using modelled scaling, not UAC data. Actual scaling and your final ATAR may differ. This tool is not affiliated with UAC.','Academy One simulation 2026.09。本工具使用模型化 scaling 提供粗略规划估算，并非采用 UAC 官方数据。实际 scaling 和最终 ATAR 可能不同；本工具与 UAC 无关联。'],
    ['Courses and expected marks','课程与预计成绩'],
    ['At least 10 units · Extension marks may be out of 50','至少 10 units · Extension 成绩可能以 50 分为满分'],
    ['<span>Course</span><span>HSC mark</span>','<span>课程</span><span>HSC 成绩</span>'],
    ['＋ Add a course','＋ 添加课程'],
    ['Update estimate','更新估算'],
    ['Simulated ATAR estimate','ATAR 模拟估算'],
    ['Updates as you edit your courses','修改课程后会自动更新'],
    ['Simulated aggregate','模拟 Aggregate'],
    ['Courses in your best 10 units','计入最佳 10 units 的课程'],
    ['How the estimate works','估算方法'],
    ['Validate the course pattern','检查课程组合'],
    ['The tool checks English and Mathematics Extension prerequisites and the core NSW ATAR eligibility rules.','工具会检查英语与 Mathematics Extension 的先修关系，以及新州 ATAR 的基本资格规则。'],
    ['Select the best 10 units','选取最佳 10 units'],
    ['At least 2 units of English are included first, followed by the highest remaining contributions.','首先计入至少 2 units 英语，再选取其余贡献最高的 units。'],
    ['Estimate your ATAR','估算 ATAR'],
    ['The aggregate is mapped to a planning estimate. Actual scaling changes from year to year.','系统将 aggregate 映射为规划估算；实际 scaling 每年都会变化。'],
    ['Remove course','删除课程'],
    ['For study planning only','仅供学习规划'],
    ['UAC calculation rules','UAC 计算规则'],
    ['href="/resources/hsc-scaling/"','href="/zh/resources/hsc-scaling/"'],
    ['HSC scaling explained','HSC Scaling 详解'],
    ['href="/hsc-tutoring/"','href="/zh/hsc-tutoring/"'],
    ['Academy One home','Academy One 首页'],
    ['ATAR calculator','ATAR 估算工具'],
    ['HSC tutoring','HSC 辅导']
  ];
  return replacements.reduce((output,[from,to])=>output.split(from).join(to),html)
    .replace('"url":"https://academyone.com.au/resources/atar-calculator/"','"url":"https://academyone.com.au/zh/resources/atar-calculator/"')
    .replace('<meta property="og:title"','<meta property="og:locale" content="zh_AU"><meta property="og:locale:alternate" content="en_AU"><meta property="og:title"');
}

for(const page of pages){
  const directory=path.join(root,'zh',page.slug);
  await mkdir(directory,{recursive:true});
  await writeFile(path.join(directory,'index.html'),pageHtml(page));
}

for(const page of sitePages){
  const directory=path.join(root,'zh',page.slug);
  await mkdir(directory,{recursive:true});
  await writeFile(path.join(directory,'index.html'),servicePageHtml(page));
}

for(const tutor of visibleTutors){
  const directory=path.join(root,'zh','tutors',tutorSlugs.get(tutor.id));
  await mkdir(directory,{recursive:true});
  await writeFile(path.join(directory,'index.html'),tutorProfileHtml(tutor));
}
await mkdir(path.join(root,'zh','tutors','profile'),{recursive:true});
await writeFile(path.join(root,'zh','tutors','profile','index.html'),tutorProfileTemplateHtml());

for(const [slug,html] of [['pricing',pricingHtml()],['tutors',tutorDirectoryHtml()]]){
  const directory=path.join(root,'zh',slug);
  await mkdir(directory,{recursive:true});
  await writeFile(path.join(directory,'index.html'),html);
}

const calculator=await readFile(path.join(root,'atar-calculator.html'),'utf8');
const calculatorDirectory=path.join(root,'zh','resources','atar-calculator');
await mkdir(calculatorDirectory,{recursive:true});
await writeFile(path.join(calculatorDirectory,'index.html'),localizeCalculator(calculator));

console.log(`Generated ${pages.length+sitePages.length+3} Chinese pages.`);
