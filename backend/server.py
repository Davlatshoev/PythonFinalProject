# server.py - the Flask API. React sends requests here; game.py does the work.
from flask import Flask, jsonify, request
import game

app = Flask(__name__)


def reply(res=None):
    # Sends back the action result AND the fresh game state.
    data = res or {"ok": True, "message": "", "event": None}
    data["state"] = game.get_state()
    return jsonify(data)


def number(value):
    try:
        return int(value)
    except (TypeError, ValueError):
        return 0   # a bad value becomes 0, which the game refuses


@app.get("/api/state")
def get_state():
    return reply()


@app.post("/api/new")
def new():
    return reply(game.new_game(str(request.json.get("name", "")).strip()[:20]))


@app.post("/api/buy")
def buy():
    data = request.json
    return reply(game.buy(str(data.get("item")), number(data.get("amount"))))


@app.post("/api/sell")
def sell():
    data = request.json
    return reply(game.sell(str(data.get("item")), number(data.get("amount"))))


@app.post("/api/travel")
def travel():
    return reply(game.travel(str(request.json.get("town"))))


@app.post("/api/finish")
def finish():
    return reply(game.finish())


@app.post("/api/borrow")
def borrow():
    return reply(game.borrow(number(request.json.get("amount"))))


@app.post("/api/repay")
def repay():
    return reply(game.repay(number(request.json.get("amount"))))


if __name__ == "__main__":
    app.run(port=5000, debug=True)