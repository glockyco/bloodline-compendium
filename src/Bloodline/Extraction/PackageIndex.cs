using System.Security.Cryptography;
using System.Text;
using Bloodline.Records;
using CUE4Parse.UE4.IO;
using CUE4Parse.UE4.IO.Objects;
using CUE4Parse.UE4.Versions;

namespace Bloodline.Extraction;

/// <summary>
/// Reads the hash the game's container stores for each packaged file and the packages each one loads. Comparing the
/// lists of two builds tells which pictures and lab checks an update left alone, without reading any package.
/// </summary>
internal static class PackageIndex
{
    public static IReadOnlyList<PackageRecord> Read(string container)
    {
        using var reader = new IoStoreReader(
            container,
            EIoStoreTocReadOptions.ReadDirectoryIndex,
            new VersionContainer(EGame.GAME_UE4_27)
        );
        reader.Mount(StringComparer.OrdinalIgnoreCase);
        var toc = reader.TocResource;
        var hashes = ChunkHashes(container, toc);
        var chunks = toc
            .ChunkIds.Select((id, index) => (id, index))
            .ToDictionary(pair => pair.id, pair => pair.index);
        // A package's bulk data, such as a texture's large sizes, lies in files of its own beside it.
        var packages = reader
            .Files.Values.OfType<FIoStoreEntry>()
            .GroupBy(file => PackagePath(file.Path), StringComparer.OrdinalIgnoreCase)
            .OrderBy(group => group.Key, StringComparer.Ordinal)
            .ToArray();
        var positions = new Dictionary<FPackageId, int>();
        for (var i = 0; i < packages.Length; i++)
            positions[FPackageId.FromName(packages[i].Key)] = i;
        var imports = new IReadOnlyList<int>[packages.Length];
        var header = reader.ContainerHeader
            ?? throw new InvalidDataException($"{container} has no container header.");
        for (var i = 0; i < header.PackageIds.Length; i++)
            if (positions.TryGetValue(header.PackageIds[i], out var position))
                imports[position] =
                [
                    .. header
                        .StoreEntries[i]
                        .ImportedPackages.Where(positions.ContainsKey)
                        .Select(id => positions[id])
                        .Distinct()
                        .Order(),
                ];
        return
        [
            .. packages.Select(
                (package, index) =>
                    new PackageRecord(
                        package.Key,
                        Hash(package.Select(file => (file, chunks[file.ChunkId]))),
                        imports[index] ?? []
                    )
            ),
        ];

        string Hash(IEnumerable<(FIoStoreEntry File, int Chunk)> files) =>
            Convert.ToHexStringLower(
                SHA256.HashData(
                    Encoding.ASCII.GetBytes(
                        string.Concat(
                            files
                                .OrderBy(file => file.File.Path, StringComparer.Ordinal)
                                .Select(file => hashes[file.Chunk])
                        )
                    )
                )
            )[..16];
    }

    /// <summary>
    /// The hash of each chunk, from the entries that end the table of contents after the directory index. CUE4Parse
    /// reads these entries from the start of the directory index, so its hashes are bytes of file names.
    /// </summary>
    private static string[] ChunkHashes(string container, FIoStoreTocResource toc)
    {
        const int EntrySize = 33;
        const int HashSize = 20;
        var bytes = File.ReadAllBytes(container);
        var start = toc.DirectoryIndexBufferOffset + toc.Header.DirectoryIndexSize;
        if (bytes.Length - start != (long)toc.ChunkIds.Length * EntrySize)
            throw new InvalidDataException(
                $"{container} does not end with one {EntrySize}-byte entry for each of its {toc.ChunkIds.Length} chunks."
            );
        var hashes = new string[toc.ChunkIds.Length];
        for (var i = 0; i < hashes.Length; i++)
            hashes[i] = Convert.ToHexStringLower(
                bytes.AsSpan((int)start + i * EntrySize, HashSize)
            );
        return hashes;
    }

    /// <summary>The name the game loads a file's package by, such as <c>/Game/Folder/Package</c>.</summary>
    internal static string PackagePath(string file)
    {
        var path = file[..file.IndexOf('.', file.LastIndexOf('/') + 1)];
        const string Content = "/Content/";
        var content = path.IndexOf(Content, StringComparison.OrdinalIgnoreCase);
        if (content < 0)
            return "/" + path;
        var root = path[..content];
        return (
                root.Equals("TheBloodline", StringComparison.OrdinalIgnoreCase)
                    ? "/Game"
                    : "/" + root.Split('/')[^1]
            )
            + "/"
            + path[(content + Content.Length)..];
    }
}
