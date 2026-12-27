import unittest
from datetime import date
from unittest.mock import Mock, patch

from scripts.backfill import fill
from scripts.refresh import carry_history


class HistoryTests(unittest.TestCase):
    @patch("scripts.backfill.build")
    def test_backfill_uses_cumulative_saturdays_and_preserves_originals(self, build):
        snapshot = dict(year=2027, updated="2026-11-14T19:00:00+00:00",
                        history={"2026-10-31": [[42, 2.9]]})
        fetch = Mock(return_value={"hustle": {}})
        build.return_value = {"players": [{"id": 1, "overall": 3}, {"id": 42, "overall": 4}]}
        fill(snapshot, date(2026, 10, 20), fetch)
        self.assertEqual([c.kwargs["through"] for c in fetch.call_args_list],
                         [date(2026, 10, 24), date(2026, 11, 7)])
        self.assertEqual(snapshot["history"]["2026-10-31"], [[42, 2.9]])
        self.assertEqual(snapshot["history"]["2026-11-07"], [[42, 4], [1, 3]])

    def test_eastern_midnight_and_retention(self):
        old = dict(year=2027, pace=500, updated="2026-12-27T04:59:00+00:00",
                   players=[dict(id=1, overall=1.25), dict(id=2, overall=4.123456789)],
                   history={"2026-12-18": [], "2026-12-19": [], "2026-12-20": []})
        same = dict(year=2027, updated="2026-12-27T04:59:59+00:00")
        carry_history(old, same)
        self.assertEqual(list(same["history"]), ["2026-12-19", "2026-12-20"])
        new = dict(year=2027, updated="2026-12-27T05:00:00+00:00")
        carry_history(old, new)
        self.assertEqual(list(new["history"]), ["2026-12-19", "2026-12-20", "2026-12-26"])
        self.assertEqual(new["history"]["2026-12-26"], [[2, 4.123456789], [1, 1.25]])

    def test_season_rollover(self):
        result = dict(year=2028)
        carry_history(dict(year=2027, pace=500), result)
        self.assertNotIn("history", result)
