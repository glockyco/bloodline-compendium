using Bloodline.Extraction;

namespace Bloodline.Tests.Extraction;

public sealed class PackageIndexTests
{
    [Theory]
    [InlineData("TheBloodline/Content/Folder/Wolf.uasset", "/Game/Folder/Wolf")]
    [InlineData("TheBloodline/Content/Folder/Fur.o.ubulk", "/Game/Folder/Fur")]
    [InlineData("Engine/Content/Basic/Cube.uasset", "/Engine/Basic/Cube")]
    [InlineData("TheBloodline/Plugins/Water/Content/Pond.umap", "/Water/Pond")]
    public void FilesOfOnePackageShareTheNameTheGameLoadsItBy(string file, string expected) =>
        Assert.Equal(expected, PackageIndex.PackagePath(file));
}
