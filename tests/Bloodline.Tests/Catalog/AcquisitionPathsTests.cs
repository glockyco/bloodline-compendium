using Bloodline.Catalog;
using Bloodline.SiteData;

namespace Bloodline.Tests.Catalog;

public sealed class AcquisitionPathsTests
{
    private static ItemPage Item(string key, params Source[] sources) =>
        new(
            key,
            "shared",
            "Shared",
            null,
            new CategoryLink("material", "Material"),
            null,
            [],
            sources
        )
        {
            VersionId = key,
        };

    private static EntityReference Ref(string key) => new(EntityKind.Item, key, key, null, null);

    private static Source Route(params string[] keys) =>
        new(
            SourceKind.Crafting,
            "Workshop",
            [],
            null,
            new Amount(1, 1),
            keys.Select(key => new ItemAmount(Ref(key), 1)).ToArray(),
            []
        );

    private static IReadOnlyList<GapEntry> Gaps(params ItemPage[] items)
    {
        var coverage = new Coverage();
        AcquisitionPaths.Check(items, coverage);
        return coverage
            .Report([])
            .Gaps.SingleOrDefault(g => g.Kind == GapKind.UnreachableItemInputs)
            ?.Entries
            ?? [];
    }

    [Fact]
    public void CyclesNeedAnIndependentEntry()
    {
        var a = Item("a", Route("b"), Route() with { Unconfirmed = true });
        var b = Item("b", Route("a"));
        var self = Item("self", Route("self"));
        Assert.Equal(3, Gaps(a, b, self).Count);
        Assert.Empty(Gaps(b, Item("a", Route("b"), Route())));
    }

    [Fact]
    public void EachRouteNeedsEveryInputAndItsCurrency()
    {
        var price = new Price(5, Ref("token"));
        var output = Item("output", Route("available", "unknown") with { Price = price });
        var available = Item("available", Route());
        var unknown = Item("unknown") with { Status = ItemStatus.NoKnownSource };
        var gap = Assert.Single(Gaps(available, unknown, output));
        Assert.Equal("output", gap.Entity?.Key);
        Assert.Equal("token, unknown", gap.Detail);
        Assert.Equal(
            "token",
            Assert.Single(Gaps(Item("sale", Route() with { Price = price }))).Detail
        );
        Assert.Empty(Gaps(output, available, Item("unknown", Route()), Item("token", Route())));
    }

    [Fact]
    public void AlternateSourceOpensDownstreamVersionsWithoutChangingSiblingStatus()
    {
        var last = Item("last", Route("first"));
        var first = Item("first", Route("sibling"), Route() with { Price = new Price(10, null) });
        var sibling = Item("sibling", Route("missing"));
        Assert.Equal("sibling", Assert.Single(Gaps(last, first, sibling)).Entity?.Key);
        Assert.Equal(ItemStatus.Obtainable, sibling.Status);
    }
}
