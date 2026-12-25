"""Run from the api folder: python3 -m unittest discover tests"""

import sys
import unittest
from pathlib import Path

from pydantic import ValidationError

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from models.requests import WeekendGetawayRequest


class WeekendGetawayRequestTest(unittest.TestCase):
    def test_accepts_normal_range(self):
        self.assertEqual(WeekendGetawayRequest(origin="YEG").weeks_ahead, 8)
        for weeks in (1, 8, 12):
            req = WeekendGetawayRequest(origin="YEG", weeks_ahead=weeks)
            self.assertEqual(req.weeks_ahead, weeks)

    def test_rejects_out_of_range(self):
        for weeks in (-1, 0, 13, 100):
            with self.assertRaises(ValidationError):
                WeekendGetawayRequest(origin="YEG", weeks_ahead=weeks)


if __name__ == "__main__":
    unittest.main()
