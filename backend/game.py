# game.py - the game LOGIC. No print() and no input() here:
# every function changes the game and RETURNS data for the web page.
import random

TOWNS = ["Frostpeak", "Ironvale", "Kingsport", "Mistwood", "Dragonfall", "Emberkeep"]
ITEMS = ["potions", "swords", "rings", "scrolls", "scales"]
BASE_PRICES = {
    "Frostpeak":  {"potions": 40,  "swords": 15, "rings": 60, "scrolls": 35, "scales": 120},
    "Ironvale":   {"potions": 55,  "swords": 20, "rings": 70, "scrolls": 25, "scales": 100},
    "Kingsport":  {"potions": 65,  "swords": 25, "rings": 80, "scrolls": 15, "scales": 85},
    "Mistwood":   {"potions": 75,  "swords": 30, "rings": 65, "scrolls": 30, "scales": 70},
    "Dragonfall": {"potions": 90,  "swords": 35, "rings": 50, "scrolls": 45, "scales": 95},
    "Emberkeep":  {"potions": 100, "swords": 40, "rings": 45, "scrolls": 55, "scales": 130},
}
MAX_DAYS = 30
MAX_LOAN = 500
INTEREST = 0.20   # 20% interest on a loan
CARGO_LIMIT = 20
state = {}  # the one running game, kept in memory


def make_prices(town):
    prices = {}
    for item, base in BASE_PRICES[town].items():
        prices[item] = round(base * random.uniform(0.8, 1.2))
    return prices


def result(ok, message, event=None):
    # Every action answers in the same shape, so React can show it easily.
    return {"ok": ok, "message": message, "event": event}


def new_game(name):
    cargo = {}
    for item in ITEMS:
        cargo[item] = 0
    state.clear()
    state.update({"name": name or "Merchant", "coins": 500, "day": 1, "town": "Kingsport",
                  "cargo": cargo, "prices": make_prices("Kingsport"), "over": False, "debt": 0})
    return result(True, f"Welcome, {state['name']}! Your journey starts in Kingsport.")


def get_state():
    # A copy of the state plus a few calculated values for the screen.
    if not state:
        return None
    worth = state["coins"]
    for item, amount in state["cargo"].items():
        worth += amount * state["prices"][item]
    worth -= state["debt"]   # money owed to the bank is subtracted
    data = dict(state)
    data.update({"worth": worth, "limit": CARGO_LIMIT, "max_days": MAX_DAYS})
    return data


def space_left():
    return CARGO_LIMIT - sum(state["cargo"].values())


def buy(item, amount):
    if state["over"] or item not in state["prices"] or amount < 1:
        return result(False, "That is not possible.")
    cost = amount * state["prices"][item]
    if cost > state["coins"]:
        return result(False, "You do not have enough coins.")
    if amount > space_left():
        return result(False, f"Your horse can only carry {space_left()} more.")
    state["coins"] -= cost
    state["cargo"][item] += amount
    return result(True, f"You bought {amount} {item} for {cost} coins.")


def sell(item, amount):
    if state["over"] or item not in state["prices"] or amount < 1:
        return result(False, "That is not possible.")
    if amount > state["cargo"][item]:
        return result(False, f"You only have {state['cargo'][item]} {item}.")
    earned = amount * state["prices"][item]
    state["coins"] += earned
    state["cargo"][item] -= amount
    return result(True, f"You sold {amount} {item} for {earned} coins.")


def road_event():
    # Returns an event dict for the animation, or None. Same chances as the terminal game.
    chance = random.random()
    if chance < 0.15:
        lost = state["coins"] // 5
        state["coins"] -= lost
        return {"kind": "bad", "icon": "👹", "text": f"Trolls! They take {lost} coins."}
    if chance < 0.25:
        state["day"] += 1
        return {"kind": "bad", "icon": "🐉", "text": "A dragon blocks the road! You lose one extra day."}
    if chance < 0.32:
        carrying = [i for i in ITEMS if state["cargo"][i] > 0]
        if not carrying:
            return {"kind": "bad", "icon": "🔥", "text": "Dragon fire scorches the road, but you carry nothing to burn."}
        item = random.choice(carrying)
        burned = (state["cargo"][item] + 1) // 2
        state["cargo"][item] -= burned
        return {"kind": "bad", "icon": "🔥", "text": f"Dragon fire! {burned} of your {item} burn up."}
    if chance < 0.39:
        gift = random.randint(20, 60)
        state["coins"] += gift
        return {"kind": "good", "icon": "🛡️", "text": f"You help a lost knight. He gives you {gift} coins."}
    if chance < 0.43:
        treasure = random.randint(80, 150)
        state["coins"] += treasure
        return {"kind": "good", "icon": "💰", "text": f"You find a sleeping dragon's hoard: {treasure} coins!"}
    return None


def travel(town):
    if state["over"] or town not in TOWNS:
        return result(False, "That is not possible.")
    if town == state["town"]:
        return result(False, f"You are already in {town}.")
    days = abs(TOWNS.index(town) - TOWNS.index(state["town"]))
    state["day"] += days
    state["town"] = town
    event = road_event()
    state["prices"] = make_prices(town)   # new town, new prices
    if state["day"] > MAX_DAYS:
        state["over"] = True
    return result(True, f"You travel {days} day(s) to {town}.", event)


def finish():
    state["over"] = True
    return result(True, "The journey is over.")


def borrow(amount):
    # One loan at a time: you get the coins now and owe the amount plus interest.
    if state["over"] or amount < 1 or amount > MAX_LOAN:
        return result(False, f"The bank lends between 1 and {MAX_LOAN} coins.")
    if state["debt"] > 0:
        return result(False, "Repay your current loan first.")
    owed = round(amount * (1 + INTEREST))
    state["coins"] += amount
    state["debt"] = owed
    return result(True, f"You borrowed {amount} coins. You must repay {owed}.")


def repay(amount):
    if state["over"] or state["debt"] == 0:
        return result(False, "You have no loan.")
    if amount < 1 or amount > state["debt"]:
        return result(False, "Choose an amount between 1 and what you owe.")
    if amount > state["coins"]:
        return result(False, "You do not have enough coins.")
    state["coins"] -= amount
    state["debt"] -= amount
    return result(True, f"You repaid {amount} coins. You still owe {state['debt']}.")
