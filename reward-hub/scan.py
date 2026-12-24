#!/usr/bin/env python3
"""Read public first-party announcement pages. Never signs in or redeems."""
import base64, concurrent.futures, datetime as dt, hashlib, html.parser, io, json, pathlib, re
from urllib.parse import urljoin, urlsplit, parse_qs
from urllib.request import Request, urlopen

SOURCES = [
    ("Brawl Stars", "https://supercell.com/en/games/brawlstars/blog/", "Supercell", "/en/games/brawlstars/blog/"),
    ("Clash Royale", "https://supercell.com/en/games/clashroyale/blog/", "Supercell", "/en/games/clashroyale/blog/"),
    ("Clash of Clans", "https://supercell.com/en/games/clashofclans/blog/", "Supercell", "/en/games/clashofclans/blog/"),
    ("Hay Day", "https://supercell.com/en/games/hayday/blog/", "Supercell", "/en/games/hayday/blog/"),
    ("Fortnite", "https://www.fortnite.com/news", "Daily", "/news/"),
    ("Rocket League", "https://www.rocketleague.com/en/news/", "Drops & quests", "/news/"),
    ("Minecraft", "https://www.minecraft.net/en-us/articles", "Drops & quests", "/article/"),
    ("Roblox / Medal", "https://medal.tv/learn", "Drops & quests", "/learn/"),
]
DIRECT = [
    ("Twitch Drops", "https://www.twitch.tv/drops/campaigns"),
    ("Discord Quests", "https://discord.com/quests"),
    ("Medal Quests", "https://medal.tv/quests"),
    ("Supercell Store", "https://store.supercell.com/"),
    ("Epic Games Store", "https://store.epicgames.com/free-games?lang=nl"),
]
VOUCHER_HOSTS = {"link.brawlstars.com", "link.clashroyale.com", "link.clashofclans.com", "link.haydaygame.com"}
MATCH = re.compile(r"\b(reward|rewards|free|gift|gifts|giveaway|drops|voucher|cape|cosmetic|winterfest|advent calendar|fan rewards)\b", re.I)
COSMETIC = re.compile(r"\b(skin|skins|cape|capes|cosmetic|cosmetics|emote|emotes|spray|sprays|pin|pins|outfit|outfits|avatar|ugc|decoration|decorations)\b", re.I)
EXCLUDE = re.compile(r"\b(gambling|casino|betting|bet|stake|loot\s?box|random|raffle|sweepstake|sweepstakes|gacha|spin|draw|mystery|18\+|adult|purchase|buy|paid|wager|starr drop|chest)\b", re.I)
OUT = pathlib.Path(__file__).with_name("feed.json")
def host(url): return (urlsplit(url).hostname or "").lower().removeprefix("www.")
def is_same_host(a,b): return host(a)==host(b)
def plain(s): return " ".join(s.split())[:220]
def ident(prefix,url): return prefix+"-"+hashlib.sha256(url.encode()).hexdigest()[:20]
def fetch(url, expected_host):
    with urlopen(Request(url, headers={"User-Agent":"CenturyRewardHub/1.0 (public announcement checker)", "Accept":"text/html"}), timeout=12) as res:
        if not is_same_host(res.geturl(),expected_host): raise ValueError("unexpected redirect")
        return res.read(2_000_000).decode("utf-8","replace")
class Page(html.parser.HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links=[]; self.cur=None; self.date=None; self.title=""; self.in_title=False
    def handle_starttag(self,tag,attrs):
        a=dict(attrs)
        if tag=="a" and a.get("href"): self.cur=[a["href"],a.get("title","")+" "+a.get("aria-label","")]
        elif tag=="img" and self.cur: self.cur[1]+=" "+a.get("alt","")
        elif tag=="meta":
            key=(a.get("property") or a.get("name") or "").lower()
            if key in {"article:published_time","datepublished","date","pubdate"}: self.date=a.get("content")
            if key=="og:title": self.title=plain(a.get("content",""))
        elif tag=="time" and a.get("datetime") and not self.date: self.date=a["datetime"]
        elif tag=="title": self.in_title=True
    def handle_data(self,data):
        if self.cur: self.cur[1]+=" "+data
        if self.in_title and not self.title: self.title=plain(data)
    def handle_endtag(self,tag):
        if tag=="a" and self.cur:
            self.links.append((self.cur[0],plain(self.cur[1]))); self.cur=None
        elif tag=="title": self.in_title=False
def parse(body):
    p=Page();p.feed(body);return p
def canonical(url):
    p=urlsplit(url)
    return p._replace(query="",fragment="").geturl()
def article_date(s):
    if not s: return None
    try:
        d=dt.datetime.fromisoformat(s.replace("Z","+00:00"))
        if d.tzinfo is None: d=d.replace(tzinfo=dt.timezone.utc)
        now=dt.datetime.now(dt.timezone.utc)
        if d>now+dt.timedelta(days=1): return None
        return d
    except (TypeError,ValueError): return None
def voucher_url(url):
    p=urlsplit(url)
    if p.scheme!="https" or p.hostname not in VOUCHER_HOSTS or p.username or p.password: return False
    q=parse_qs(p.query)
    return q.get("action",[""])[0].lower() in {"voucher","redeem","redeemvoucher"} and any(q.get(k) for k in ("code","voucher","token"))
def qr(url):
    import qrcode
    im=qrcode.make(url); b=io.BytesIO();im.save(b,format="PNG")
    return "data:image/png;base64,"+base64.b64encode(b.getvalue()).decode()
def scan(spec):
    name,url,category,path=spec
    source={"name":name,"url":url,"status":"unavailable","count":0}
    items=[]
    try: listing=parse(fetch(url,url))
    except Exception as e:
        print(name, "listing unavailable:", type(e).__name__);return source,items
    source["status"]="ok"
    seen=set()
    candidates=[]
    for href,title in listing.links:
        link=canonical(urljoin(url,href)); p=urlsplit(link)
        if p.scheme!="https" or not is_same_host(link,url) or path not in p.path or p.path.rstrip("/")==urlsplit(url).path.rstrip("/") or link in seen: continue
        if not title or len(title)<8: title=plain(p.path.rstrip("/").rsplit("/",1)[-1].replace("-"," "))
        if len(title)<8: continue
        seen.add(link)
        # Inspect a small, bounded set of recent publisher links. No account data.
        candidates.append((link,title))
        if len(candidates)>=18: break
    # Prefer likely reward posts and inspect just a few recent Supercell articles for vouchers.
    eligible=[(link,title) for link,title in candidates if MATCH.search(title) and not EXCLUDE.search(title)]
    to_check=list(dict.fromkeys(eligible[:5]+(candidates[:4] if category=="Supercell" else [])))
    for link,title in to_check:
        try: page=parse(fetch(link,url))
        except Exception as e:
            print(name,"article skipped:",type(e).__name__);continue
        published=article_date(page.date)
        if published and published<dt.datetime.now(dt.timezone.utc)-dt.timedelta(days=35): continue
        actual=plain(page.title) or title
        if MATCH.search(title+" "+actual) and not EXCLUDE.search(title+" "+actual) and COSMETIC.search(title+" "+actual):
            item={"id":ident("news",link),"kind":"news","category":category,"game":name,"title":actual,
                "description":"Publisher announcement mentioning a cosmetic or reward. Read the official article for dates and eligibility; current claimability is not verified.",
                "label":"Announcement","url":link,"source":link}
            if published: item["published"]=published.isoformat()
            items.append(item)
        if category=="Supercell":
            for href,label in page.links:
                target=urljoin(link,href)
                context=label+" "+actual
                if not voucher_url(target) or EXCLUDE.search(context) or not COSMETIC.search(context): continue
                try: image=qr(target)
                except Exception: image=None
                item={"id":ident("voucher",target),"kind":"voucher","category":category,"game":name,
                    "title":plain(label) if len(label)>5 else "Publisher cosmetic voucher",
                    "description":"Voucher found in an official publisher announcement. Redemption or stock is not guaranteed. Check the original source before opening.",
                    "label":"Voucher","url":target,"source":link}
                if image: item["qr"]=image
                if published: item["published"]=published.isoformat()
                items.append(item)
    unique={i["id"]:i for i in items}; source["count"]=len(unique)
    return source,list(unique.values())
def main():
    with concurrent.futures.ThreadPoolExecutor(max_workers=8) as pool:
        results=list(pool.map(scan,SOURCES))
    sources=[r[0] for r in results]+[{"name":n,"url":u,"status":"account","count":0} for n,u in DIRECT]
    items={i["id"]:i for _,rows in results for i in rows}
    feed={"updatedAt":dt.datetime.now(dt.timezone.utc).isoformat(),"sources":sources,"items":list(items.values())}
    OUT.write_text(json.dumps(feed,ensure_ascii=False,indent=2)+"\n",encoding="utf-8")
    print("Publisher sources checked:",sum(x["status"]=="ok" for x in sources),"matches:",len(items))
if __name__=="__main__": main()
