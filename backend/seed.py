from dotenv import load_dotenv
load_dotenv()

from app.database import Base, SessionLocal, engine
from app.models import Product

Base.metadata.create_all(bind=engine)


def image(photo_id: str) -> str:
    return f"https://images.unsplash.com/{photo_id}?auto=format&fit=crop&w=720&q=80"


products = [
    ("everyday-tee", "Everyday cotton T-shirt", "Soft, breathable cotton for an easy everyday layer.", 599, "Shirts", "photo-1521572163474-6864f9cf17ab", 100),
    ("linen-shirt", "Relaxed linen shirt", "A relaxed fit linen-blend shirt for brighter days.", 1199, "Shirts", "photo-1603252109303-2751441dd157", 100),
    ("oversized-shirt", "Weekend overshirt", "A versatile extra layer with a comfortable roomy fit.", 1399, "Shirts", "photo-1598033129183-c4f50c736f10", 100),
    ("straight-jeans", "Straight-fit denim jeans", "Classic straight-leg denim made for all-day comfort.", 1599, "Pants", "photo-1542272604-787c3835535d", 100),
    ("chino-pants", "Everyday cotton chinos", "Easy cotton chinos that go from workdays to weekends.", 1299, "Pants", "photo-1473966968600-fa801b869a1a", 100),
    ("classic-watch", "Classic dial wristwatch", "A clean, timeless dial with a comfortable everyday strap.", 2499, "Watches", "photo-1523275335684-37898b6baf30", 100),
    ("minimal-watch", "Minimal mesh watch", "A pared-back face and fine mesh strap for a polished finish.", 3199, "Watches", "photo-1524592094714-0f0654e20314", 100),
    ("canvas-sneakers", "Canvas everyday sneakers", "Light, versatile canvas sneakers for wherever the day goes.", 1399, "Shoes", "photo-1525966222134-fcfa99b8ae77", 100),
    ("leather-loafers", "Soft leather loafers", "A smart-casual slip-on with a soft, easy-wear finish.", 2299, "Shoes", "photo-1533867617858-e7b97e060509", 100),
    ("daily-tote", "Everyday carryall tote", "A roomy everyday tote for work, errands and weekends.", 899, "Bags", "photo-1548036328-c9fa89d128fa", 100),
    ("city-backpack", "City daypack", "A clean, practical backpack with room for daily essentials.", 1799, "Bags", "photo-1553062407-98eeb64c6a62", 100),
    ("sunglasses", "Everyday frame sunglasses", "A versatile frame to finish off your everyday look.", 799, "Accessories", "photo-1511499767150-a48a237f0083", 100),
    ("leather-wallet", "Slim fold wallet", "A compact everyday wallet with a neat, durable finish.", 699, "Accessories", "photo-1627123424574-724758594e93", 100),
    ("everyday-belt", "Classic buckle belt", "A simple finishing touch for your favourite trousers.", 649, "Accessories", "photo-1627123424574-724758594e93", 100),
    ("silver-chain", "Layered silver-tone chain", "An easy-to-layer chain that adds a subtle finishing touch.", 549, "Accessories", "photo-1611652022419-a9419f74343d", 100),
]

electronics = [
    ("apple-iphone-17", "Apple iPhone 17", "Smartphone with the Apple A19 chip and Super Retina XDR display.", 89999, "Electronics", "photo-1511707171634-5f897ff02aa9"),
    ("google-pixel-10-pro", "Google Pixel 10 Pro", "Google Tensor G5 smartphone with advanced AI camera features.", 79999, "Electronics", "photo-1512499617640-c74ae3a79d37"),
    ("samsung-galaxy-s26-ultra", "Samsung Galaxy S26 Ultra", "Premium smartphone with 200MP camera system.", 129999, "Electronics", "photo-1511707171634-5f897ff02aa9"),
    ("macbook-pro-16", "Apple MacBook Pro 16-inch", "Powerful laptop for creative work, study and everyday productivity.", 249900, "Electronics", "photo-1496181133206-80ce9b88a853"),
    ("dell-xps-14", "Dell XPS 14", "Slim high-performance laptop for work and entertainment.", 169900, "Electronics", "photo-1517336714731-489689fd1ca8"),
    ("ipad-pro-13", "Apple iPad Pro 13-inch", "Large-format tablet for work, creativity and entertainment.", 129900, "Electronics", "photo-1544244015-0df4b3ffc6b0"),
    ("galaxy-tab-s11", "Samsung Galaxy Tab S11", "Versatile Android tablet for browsing, study and streaming.", 74999, "Electronics", "photo-1561154464-82e9adf32764"),
    ("airpods-pro-3", "Apple AirPods Pro 3", "Wireless earbuds with active noise cancellation.", 24900, "Electronics", "photo-1606220945770-b5b6c2c55bf1"),
    ("sony-headphones-xm6", "Sony WH-1000XM6", "Premium wireless noise-cancelling headphones.", 34900, "Electronics", "photo-1484704849700-f032a568e944"),
    ("sony-playstation-5", "Sony PlayStation 5 Slim", "Next-generation gaming console for immersive play.", 54990, "Electronics", "photo-1608043152269-423dbba4e7e1"),
]


def seed():
    db = SessionLocal()
    try:
        for product_id, name, description, price, category, photo, stock in products:
            db.merge(Product(id=product_id, name=name, description=description, price=price, category=category, image_url=image(photo), stock=stock))
        for product_id, name, description, price, category, photo in electronics:
            db.merge(Product(id=product_id, name=name, description=description, price=price, category=category, image_url=image(photo), stock=50))
        db.commit()
        print(f"Seeded {len(products) + len(electronics)} products.")
    finally:
        db.close()


if __name__ == "__main__":
    seed()
