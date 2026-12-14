export function Header({name,count}){
return <header><button className="logo" data-a="home">CHURN<sup>®</sup></button>
<nav><button data-a="shakes">Shakes</button><button data-a="menu">Menu</button><button data-a="ingredients">Ingredients</button><button data-a="visit">Visit</button><button data-a="book">Book a table</button><button data-a="reviews">Reviews</button></nav>
<div className="actions"><button data-a="account"><svg viewBox="0 0 24 24"><circle cx="12" cy="7" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/></svg><span id="user">{name||'Sign in'}</span></button><button className="dark" data-a="bag"><svg viewBox="0 0 24 24"><path d="M4 7h16l1 14H3zM8 10V6a4 4 0 0 1 8 0v4"/></svg>Bag <span id="count">{count}</span></button></div></header>
}
export function Footer(){
return <footer id="visit" className="night">
<div className="visitrow"><div><h2 className="poster">Be first<br/>to the<br/>next pour.</h2><p>Get the next flavour announcement by email.</p><form id="subscribe"><input type="email" required placeholder="your@email.com" name="email" aria-label="Email for new flavours"/><button>Count me in</button></form></div>
<svg className="glass" viewBox="0 0 140 250" aria-hidden="true"><defs><linearGradient id="shine"><stop stopColor="#fff" stopOpacity=".55"/><stop offset=".3" stopColor="#fff" stopOpacity=".06"/><stop offset=".7" stopColor="#fff" stopOpacity=".16"/><stop offset="1" stopColor="#fff" stopOpacity=".52"/></linearGradient></defs><g fill="url(#shine)" stroke="#fff9"><path d="M10 18 Q20 156 59 175 Q70 196 58 212 L20 230 Q70 244 120 230 L82 212 Q70 196 81 175 Q120 156 130 18Z"/><ellipse cx="70" cy="18" rx="60" ry="9"/><path d="M25 24Q32 148 60 170L46 26M115 24Q108 148 80 170L94 26M61 27L70 171L79 27"/></g></svg>
<div><h4>Visit</h4>Kuwait City, KW<h4>Hours</h4>Daily · 8 AM – 10 PM<br/><button data-a="book">Book a table ↗</button></div>
<div><h4>Explore</h4><button data-a="menu">Menu</button><button data-a="reviews">Reviews</button><button data-a="shakes">Back to top ↑</button></div></div>
<div className="melt">CHURN{[5,13,23,35,45,55,62,73,81,95].map((v,i)=><i key={v} style={{left:v+'%',height:2+i%4+'vw'}}/>)}</div>
</footer>
}
